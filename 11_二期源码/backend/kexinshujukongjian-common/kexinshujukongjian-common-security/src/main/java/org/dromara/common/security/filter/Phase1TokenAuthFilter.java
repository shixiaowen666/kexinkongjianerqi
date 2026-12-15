package org.dromara.common.security.filter;

import cn.dev33.satoken.annotation.SaIgnore;
import cn.dev33.satoken.session.SaSession;
import cn.dev33.satoken.stp.StpUtil;
import cn.dev33.satoken.stp.parameter.SaLoginParameter;
import cn.dev33.satoken.util.SaTokenConsts;
import com.fasterxml.jackson.databind.JsonNode;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.domain.model.LoginUser;
import org.dromara.common.core.enums.UserType;
import org.dromara.common.core.utils.SpringUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.common.security.config.properties.Phase1AuthProperties;
import org.dromara.common.security.config.properties.SecurityProperties;
import org.dromara.common.security.service.Phase1UserResolver;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerExecutionChain;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/**
 * 一期统一认证 token 校验过滤器
 * <p>
 * 每次请求携带的一期 token 都调用一期 {@code /system/user/getInfo} 校验，
 * 返回有效用户信息时在二期建立本地 Sa-Token 会话并透传二期权限，否则返回 token 失效。
 *
 * @author 蚂蚁
 */
@Slf4j
public class Phase1TokenAuthFilter extends OncePerRequestFilter {

    private final Phase1AuthProperties phase1AuthProperties;
    private final SecurityProperties securityProperties;
    private final Phase1UserResolver phase1UserResolver;
    private final HttpClient httpClient;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();
    private final Cache<String, String> localTokenCache = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterWrite(50, TimeUnit.MINUTES)
        .build();

    public Phase1TokenAuthFilter(Phase1AuthProperties phase1AuthProperties, SecurityProperties securityProperties,
                                 Phase1UserResolver phase1UserResolver) {
        this.phase1AuthProperties = phase1AuthProperties;
        this.securityProperties = securityProperties;
        this.phase1UserResolver = phase1UserResolver;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofMillis(Math.max(phase1AuthProperties.getConnectTimeoutMs(), 100)))
            .build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            chain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (isExcluded(path) || !isProtectedHandler(request)) {
            chain.doFilter(request, response);
            return;
        }

        String token = resolveToken(request);
        String clientId = resolveClientId(request);
        if (StringUtils.isBlank(token)) {
            writeTokenInvalid(response);
            return;
        }

        LoginUser loginUser = fetchPhase1LoginUser(token, clientId, request);
        if (loginUser == null) {
            invalidateCachedSession(cacheKey(token, clientId));
            writeTokenInvalid(response);
            return;
        }

        if (!establishLocalSession(cacheKey(token, clientId), loginUser, clientId)) {
            writeTokenInvalid(response);
            return;
        }
        chain.doFilter(request, response);
    }

    private boolean isExcluded(String path) {
        if (path.startsWith("/actuator/")) {
            return true;
        }
        String[] excludes = securityProperties.getExcludes();
        if (excludes != null) {
            for (String exclude : excludes) {
                if (pathMatcher.match(exclude, path)) {
                    return true;
                }
            }
        }
        String ssePath = SpringUtils.getProperty("sse.path");
        return StringUtils.isNotBlank(ssePath) && pathMatcher.match(ssePath, path);
    }

    private boolean isProtectedHandler(HttpServletRequest request) {
        try {
            RequestMappingHandlerMapping handlerMapping = SpringUtils.getBean(
                "requestMappingHandlerMapping", RequestMappingHandlerMapping.class);
            HandlerExecutionChain handlerChain = handlerMapping.getHandler(request);
            if (handlerChain == null || !(handlerChain.getHandler() instanceof HandlerMethod handlerMethod)) {
                return false;
            }
            return !AnnotatedElementUtils.hasAnnotation(handlerMethod.getMethod(), SaIgnore.class)
                && !AnnotatedElementUtils.hasAnnotation(handlerMethod.getBeanType(), SaIgnore.class);
        } catch (Exception e) {
            log.debug("解析请求处理器失败，跳过一期 token 校验: {}", e.getMessage());
            return false;
        }
    }

    private String resolveToken(HttpServletRequest request) {
        String tokenName = StpUtil.getTokenName();
        String token = request.getHeader(StringUtils.isNotBlank(tokenName) ? tokenName : HttpHeaders.AUTHORIZATION);
        if (StringUtils.isBlank(token)) {
            return null;
        }
        token = token.trim();
        String prefix = "Bearer ";
        if (token.regionMatches(true, 0, prefix, 0, prefix.length())) {
            token = token.substring(prefix.length()).trim();
        }
        return token;
    }

    private String resolveClientId(HttpServletRequest request) {
        String clientId = request.getHeader(LoginHelper.CLIENT_KEY);
        return StringUtils.isNotBlank(clientId) ? clientId : phase1AuthProperties.getClientId();
    }

    private LoginUser fetchPhase1LoginUser(String token, String clientId, HttpServletRequest request) {
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(buildUserInfoUri())
                .timeout(Duration.ofMillis(Math.max(phase1AuthProperties.getReadTimeoutMs(), 100)))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .header(LoginHelper.CLIENT_KEY, clientId)
                .GET();
            String clientPlat = request.getHeader("Client-Plat");
            if (StringUtils.isNotBlank(clientPlat)) {
                builder.header("Client-Plat", clientPlat);
            }
            HttpResponse<String> response = httpClient.send(
                builder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) {
                log.warn("一期获取用户信息接口返回 HTTP {}，token 判定无效", response.statusCode());
                return null;
            }
            JsonNode root = JsonUtils.getObjectMapper().readTree(response.body());
            if (root == null || root.path("code").asInt(-1) != 200) {
                log.warn("一期获取用户信息接口返回业务失败: code={}", root == null ? null : root.path("code").asText());
                return null;
            }
            JsonNode data = root.path("data");
            JsonNode user = data.path("user");
            if (!data.isObject() || !user.isObject()) {
                log.warn("一期获取用户信息接口返回的用户信息为空，token 判定无效");
                return null;
            }
            LoginUser phase1LoginUser = buildLoginUser(user, data, clientId);
            if (phase1LoginUser == null) {
                return null;
            }
            if (phase1UserResolver == null) {
                return phase1LoginUser;
            }
            try {
                LoginUser resolved = phase1UserResolver.resolve(phase1LoginUser);
                return resolved != null ? resolved : phase1LoginUser;
            } catch (Exception e) {
                log.error("一期用户落地二期本地用户失败，沿用一期身份: userId={}", phase1LoginUser.getUserId(), e);
                return phase1LoginUser;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("一期获取用户信息请求被中断，token 判定无效");
            return null;
        } catch (Exception e) {
            log.warn("一期获取用户信息请求失败，token 判定无效: {}", e.getMessage());
            return null;
        }
    }

    private URI buildUserInfoUri() {
        String baseUrl = phase1AuthProperties.getBaseUrl();
        String userInfoPath = phase1AuthProperties.getUserInfoPath();
        if (StringUtils.isBlank(userInfoPath)) {
            userInfoPath = "/system/user/getInfo";
        }
        if (!userInfoPath.startsWith("/")) {
            userInfoPath = "/" + userInfoPath;
        }
        if (baseUrl.endsWith("/")) {
            baseUrl = baseUrl.substring(0, baseUrl.length() - 1);
        }
        return URI.create(baseUrl + userInfoPath);
    }

    private LoginUser buildLoginUser(JsonNode userNode, JsonNode dataNode, String clientId) {
        Long userId = longValue(userNode, "userId");
        if (userId == null) {
            log.warn("一期获取用户信息接口未返回 userId，token 判定无效");
            return null;
        }
        LoginUser loginUser = new LoginUser();
        loginUser.setUserId(userId);
        loginUser.setTenantId(text(userNode, "tenantId"));
        loginUser.setDeptId(longValue(userNode, "deptId"));
        loginUser.setDeptCategory(text(userNode, "deptCategory"));
        loginUser.setDeptName(text(userNode, "deptName"));
        String userType = text(userNode, "userType");
        loginUser.setUserType(StringUtils.isNotBlank(userType) ? userType : UserType.SYS_USER.getUserType());
        String username = text(userNode, "userName");
        loginUser.setUsername(StringUtils.isNotBlank(username) ? username : text(userNode, "username"));
        String nickname = text(userNode, "nickName");
        loginUser.setNickname(StringUtils.isNotBlank(nickname) ? nickname : text(userNode, "nickname"));
        loginUser.setMenuPermission(readStringSet(dataNode.path("permissions")));
        loginUser.setRolePermission(readStringSet(dataNode.path("roles")));
        loginUser.setClientKey(clientId);
        loginUser.setDeviceType("web");
        loginUser.setLoginTime(System.currentTimeMillis());
        return loginUser;
    }

    private boolean establishLocalSession(String cacheKey, LoginUser loginUser, String clientId) {
        String localToken = localTokenCache.getIfPresent(cacheKey);
        if (StringUtils.isNotBlank(localToken)) {
            try {
                LoginUser existing = LoginHelper.getLoginUser(localToken);
                if (existing != null) {
                    SaSession tokenSession = StpUtil.getTokenSessionByToken(localToken);
                    if (tokenSession != null) {
                        loginUser.setToken(localToken);
                        tokenSession.set(LoginHelper.LOGIN_USER_KEY, loginUser);
                        SaLoginParameter parameter = new SaLoginParameter();
                        parameter.setIsWriteHeader(false);
                        StpUtil.setTokenValue(localToken, parameter);
                        return true;
                    }
                }
            } catch (Exception e) {
                log.debug("复用二期本地会话失败，将重新建立: {}", e.getMessage());
            }
            localTokenCache.invalidate(cacheKey);
        }
        try {
            SaLoginParameter model = new SaLoginParameter();
            model.setDeviceType("web");
            model.setTimeout(3600L);
            model.setIsShare(false);
            model.setIsWriteHeader(false);
            model.setExtra(LoginHelper.CLIENT_KEY, clientId);
            LoginHelper.login(loginUser, model);
            String newToken = StpUtil.getTokenValue();
            if (StringUtils.isBlank(newToken)) {
                return false;
            }
            loginUser.setToken(newToken);
            StpUtil.getTokenSession().set(LoginHelper.LOGIN_USER_KEY, loginUser);
            localTokenCache.put(cacheKey, newToken);
            return true;
        } catch (Exception e) {
            log.error("建立二期本地会话失败，token 判定无效", e);
            return false;
        }
    }

    private void invalidateCachedSession(String cacheKey) {
        String localToken = localTokenCache.getIfPresent(cacheKey);
        if (StringUtils.isBlank(localToken)) {
            return;
        }
        localTokenCache.invalidate(cacheKey);
        try {
            StpUtil.logoutByTokenValue(localToken);
        } catch (Exception e) {
            log.debug("清理二期末地会话失败: {}", e.getMessage());
        }
    }

    private String cacheKey(String token, String clientId) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                .digest((clientId + ":" + token).getBytes(StandardCharsets.UTF_8));
            char[] hex = "0123456789abcdef".toCharArray();
            StringBuilder builder = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                builder.append(hex[(b >> 4) & 0x0f]).append(hex[b & 0x0f]);
            }
            return builder.toString();
        } catch (Exception e) {
            return Integer.toHexString((clientId + ":" + token).hashCode());
        }
    }

    private void writeTokenInvalid(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType(SaTokenConsts.CONTENT_TYPE_APPLICATION_JSON);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write("{\"code\":401,\"msg\":\"token失效\",\"data\":null}");
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (value == null || value.isNull()) {
            return null;
        }
        String text = value.asText();
        return StringUtils.isBlank(text) ? null : text;
    }

    private static Long longValue(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (value == null || value.isNull()) {
            return null;
        }
        if (value.isIntegralNumber()) {
            return value.asLong();
        }
        String text = value.asText();
        if (StringUtils.isBlank(text)) {
            return null;
        }
        try {
            return Long.valueOf(text.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static Set<String> readStringSet(JsonNode arrayNode) {
        Set<String> result = new HashSet<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode item : arrayNode) {
                String value = null;
                if (item.isTextual()) {
                    value = item.asText();
                } else if (item.isObject()) {
                    value = text(item, "roleKey");
                }
                if (StringUtils.isNotBlank(value)) {
                    result.add(value);
                }
            }
        }
        return result;
    }

}
