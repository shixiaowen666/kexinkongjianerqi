package org.dromara.web.controller;

import cn.dev33.satoken.annotation.SaIgnore;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.security.config.properties.Phase1AuthProperties;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * 统一身份认证（4A）代理
 * <p>
 * 二期前端统一通过本控制器调用一期后端的 /auth/uam/* 接口，
 * 由一期后端按当前环境配置生成统一认证地址并完成授权码换票，
 * 避免前端硬编码 redirect_uri 导致回跳到一期后台。
 *
 * @author 蚂蚁
 */
@Slf4j
@SaIgnore
@RequiredArgsConstructor
@RestController
@RequestMapping("/auth/uam")
public class UamAuthController {

    private final Phase1AuthProperties phase1AuthProperties;

    /**
     * 获取统一身份认证登录地址
     */
    @GetMapping("/entry")
    public ResponseEntity<String> entry(HttpServletRequest request) {
        return forward("GET", "/auth/uam/entry", request, null);
    }

    /**
     * 授权码换票
     */
    @PostMapping("/loginByCode")
    public ResponseEntity<String> loginByCode(HttpServletRequest request, @RequestBody(required = false) String body) {
        return forward("POST", "/auth/uam/loginByCode", request, body);
    }

    /**
     * 统一认证退出
     */
    @GetMapping("/logout")
    public ResponseEntity<String> logout(HttpServletRequest request) {
        return forward("GET", "/auth/uam/logout", request, null);
    }

    private ResponseEntity<String> forward(String method, String path, HttpServletRequest request, String body) {
        String query = request.getQueryString();
        String target = phase1AuthProperties.getBaseUrl() + path + (StringUtils.isNotBlank(query) ? "?" + query : "");
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(target))
                .timeout(Duration.ofMillis(Math.max(phase1AuthProperties.getReadTimeoutMs(), 100)))
                .header("Content-Type", MediaType.APPLICATION_JSON_VALUE);
            String clientId = request.getHeader("clientid");
            if (StringUtils.isBlank(clientId)) {
                clientId = phase1AuthProperties.getClientId();
            }
            builder.header("clientid", clientId);
            String plat = request.getHeader("Client-Plat");
            if (StringUtils.isNotBlank(plat)) {
                builder.header("Client-Plat", plat);
            }
            String authorization = request.getHeader("Authorization");
            if (StringUtils.isNotBlank(authorization)) {
                builder.header("Authorization", authorization);
            }
            if ("POST".equals(method)) {
                builder.POST(HttpRequest.BodyPublishers.ofString(body == null ? "" : body, StandardCharsets.UTF_8));
            } else {
                builder.GET();
            }
            HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(Math.max(phase1AuthProperties.getConnectTimeoutMs(), 100)))
                .build();
            HttpResponse<String> response = httpClient.send(builder.build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            log.info("统一认证代理 {} -> {}，HTTP {}", path, phase1AuthProperties.getBaseUrl(), response.statusCode());
            return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(response.body());
        } catch (Exception e) {
            log.error("统一认证代理调用一期失败: {}", e.getMessage(), e);
            return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"code\":500,\"msg\":\"统一认证服务调用失败，请稍后重试\",\"data\":null}");
        }
    }
}
