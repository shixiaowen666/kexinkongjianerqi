package org.dromara.system.service.impl;

import cn.dev33.satoken.stp.StpUtil;
import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.convert.Convert;
import cn.hutool.core.util.ObjectUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.dromara.common.core.constant.CacheNames;
import org.dromara.common.core.domain.dto.OssDTO;
import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.service.OssService;
import org.dromara.common.core.utils.MapstructUtils;
import org.dromara.common.core.utils.ServletUtils;
import org.dromara.common.core.utils.SpringUtils;
import org.dromara.common.core.utils.StreamUtils;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.common.core.utils.file.FileUtils;
import org.dromara.common.security.config.properties.Phase1AuthProperties;
import org.dromara.common.json.utils.JsonUtils;
import org.dromara.common.mybatis.core.page.PageQuery;
import org.dromara.common.mybatis.core.page.TableDataInfo;
import org.dromara.common.satoken.utils.LoginHelper;
import org.dromara.common.oss.core.OssClient;
import org.dromara.common.oss.entity.UploadResult;
import org.dromara.common.oss.enums.AccessPolicyType;
import org.dromara.common.oss.factory.OssFactory;
import org.dromara.system.domain.SysOss;
import org.dromara.system.domain.SysOssExt;
import org.dromara.system.domain.bo.SysOssBo;
import org.dromara.system.domain.vo.SysOssVo;
import org.dromara.system.mapper.SysOssMapper;
import org.dromara.system.service.ISysOssService;
import org.jetbrains.annotations.NotNull;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * 文件上传 服务层实现
 *
 * @author 蚂蚁
 */
@Slf4j
@RequiredArgsConstructor
@Service
public class SysOssServiceImpl implements ISysOssService, OssService {

    private static final String PHASE1_OSS_SERVICE = "phase1";

    /** 允许上传的文件扩展名（白名单） */
    private static final Set<String> ALLOWED_SUFFIXES = Set.of(
        ".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".ico",
        ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".ofd", ".rtf", ".wps", ".et", ".dps",
        ".txt", ".md", ".csv", ".xml", ".json",
        ".zip", ".rar", ".7z", ".tar", ".gz",
        ".mp4", ".mp3", ".wav"
    );

    private final SysOssMapper baseMapper;
    private final Phase1AuthProperties phase1AuthProperties;

    /** 一期上传最近一次连接/超时失败后的熔断截止时间戳（毫秒），期间快速失败避免线程堆积 */
    private volatile long phase1UploadBlockedUntil = 0L;

    /** 一期上传使用的 HttpClient（复用以避免每次请求创建线程/连接池） */
    private volatile HttpClient phase1UploadHttpClient;

    /**
     * 查询OSS对象存储列表
     *
     * @param bo        OSS对象存储分页查询对象
     * @param pageQuery 分页查询实体类
     * @return 结果
     */
    @Override
    public TableDataInfo<SysOssVo> queryPageList(SysOssBo bo, PageQuery pageQuery) {
        LambdaQueryWrapper<SysOss> lqw = buildQueryWrapper(bo);
        Page<SysOssVo> result = baseMapper.selectVoPage(pageQuery.build(), lqw);
        List<SysOssVo> filterResult = StreamUtils.toList(result.getRecords(), this::matchingUrl);
        result.setRecords(filterResult);
        return TableDataInfo.build(result);
    }

    /**
     * 根据一组 ossIds 获取对应的 SysOssVo 列表
     *
     * @param ossIds 一组文件在数据库中的唯一标识集合
     * @return 包含 SysOssVo 对象的列表
     */
    @Override
    public List<SysOssVo> listByIds(Collection<Long> ossIds) {
        List<SysOssVo> list = new ArrayList<>();
        for (Long id : ossIds) {
            SysOssVo vo = loadOssVo(id);
            if (ObjectUtil.isNotNull(vo)) {
                try {
                    list.add(this.matchingUrl(vo));
                } catch (Exception ignored) {
                    // 如果oss异常无法连接则将数据直接返回
                    list.add(vo);
                }
            }
        }
        return list;
    }

    /**
     * 根据一组 ossIds 获取对应文件的 URL 列表
     *
     * @param ossIds 以逗号分隔的 ossId 字符串
     * @return 以逗号分隔的文件 URL 字符串
     */
    @Override
    public String selectUrlByIds(String ossIds) {
        List<String> list = new ArrayList<>();
        for (Long id : StringUtils.splitTo(ossIds, Convert::toLong)) {
            SysOssVo vo = loadOssVo(id);
            if (ObjectUtil.isNotNull(vo)) {
                try {
                    list.add(this.matchingUrl(vo).getUrl());
                } catch (Exception ignored) {
                    // 如果oss异常无法连接则将数据直接返回
                    list.add(vo.getUrl());
                }
            }
        }
        return StringUtils.joinComma(list);
    }

    @Override
    public List<OssDTO> selectByIds(String ossIds) {
        List<OssDTO> list = new ArrayList<>();
        for (Long id : StringUtils.splitTo(ossIds, Convert::toLong)) {
            SysOssVo vo = loadOssVo(id);
            if (ObjectUtil.isNotNull(vo)) {
                try {
                    vo.setUrl(this.matchingUrl(vo).getUrl());
                    list.add(BeanUtil.toBean(vo, OssDTO.class));
                } catch (Exception ignored) {
                    // 如果oss异常无法连接则将数据直接返回
                    list.add(BeanUtil.toBean(vo, OssDTO.class));
                }
            }
        }
        return list;
    }

    private LambdaQueryWrapper<SysOss> buildQueryWrapper(SysOssBo bo) {
        Map<String, Object> params = bo.getParams();
        LambdaQueryWrapper<SysOss> lqw = Wrappers.lambdaQuery();
        lqw.like(StringUtils.isNotBlank(bo.getFileName()), SysOss::getFileName, bo.getFileName());
        lqw.like(StringUtils.isNotBlank(bo.getOriginalName()), SysOss::getOriginalName, bo.getOriginalName());
        lqw.eq(StringUtils.isNotBlank(bo.getFileSuffix()), SysOss::getFileSuffix, bo.getFileSuffix());
        lqw.eq(StringUtils.isNotBlank(bo.getUrl()), SysOss::getUrl, bo.getUrl());
        lqw.between(params.get("beginCreateTime") != null && params.get("endCreateTime") != null,
            SysOss::getCreateTime, params.get("beginCreateTime"), params.get("endCreateTime"));
        lqw.eq(ObjectUtil.isNotNull(bo.getCreateBy()), SysOss::getCreateBy, bo.getCreateBy());
        lqw.eq(StringUtils.isNotBlank(bo.getService()), SysOss::getService, bo.getService());
        lqw.orderByAsc(SysOss::getOssId);
        return lqw;
    }

    /**
     * 根据 ossId 从缓存或数据库中获取 SysOssVo 对象
     *
     * @param ossId 文件在数据库中的唯一标识
     * @return SysOssVo 对象，包含文件信息
     */
    @Cacheable(cacheNames = CacheNames.SYS_OSS, key = "#ossId")
    @Override
    public SysOssVo getById(Long ossId) {
        return baseMapper.selectVoById(ossId);
    }


    /**
     * 文件下载方法，支持一次性下载完整文件
     *
     * @param ossId    OSS对象ID
     * @param response HttpServletResponse对象，用于设置响应头和向客户端发送文件内容
     */
    @Override
    public void download(Long ossId, HttpServletResponse response) throws IOException {
        SysOssVo sysOss = loadOssVo(ossId);
        if (ObjectUtil.isNull(sysOss)) {
            throw new ServiceException("文件数据不存在!");
        }
        if (PHASE1_OSS_SERVICE.equals(sysOss.getService())) {
            proxyPhase1File(sysOss, response, true);
            return;
        }
        writeInlineOrAttachmentHeader(response, sysOss.getOriginalName(), true);
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE + "; charset=UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        OssClient storage = OssFactory.instance(sysOss.getService());
        storage.download(sysOss.getFileName(), response.getOutputStream(), response::setContentLengthLong);
    }

    @Override
    public void preview(Long ossId, HttpServletResponse response) throws IOException {
        SysOssVo sysOss = loadOssVo(ossId);
        if (ObjectUtil.isNull(sysOss)) {
            throw new ServiceException("文件数据不存在!");
        }
        if (PHASE1_OSS_SERVICE.equals(sysOss.getService())) {
            proxyPhase1File(sysOss, response, false);
            return;
        }
        writeInlineOrAttachmentHeader(response, sysOss.getOriginalName(), false);
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE + "; charset=UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        OssClient storage = OssFactory.instance(sysOss.getService());
        storage.download(sysOss.getFileName(), response.getOutputStream(), response::setContentLengthLong);
    }

    /**
     * 上传 MultipartFile 到对象存储服务，并保存文件信息到数据库
     *
     * @param file 要上传的 MultipartFile 对象
     * @return 上传成功后的 SysOssVo 对象，包含文件信息
     * @throws ServiceException 如果上传过程中发生异常，则抛出 ServiceException 异常
     */
    @Override
    public SysOssVo upload(MultipartFile file) {
        if (ObjectUtil.isNull(file) || file.isEmpty()) {
            throw new ServiceException("上传文件不能为空");
        }
        // 服务端统一的文件名校验与白名单，避免路径遍历/危险文件上传
        String originalfileName = sanitizeFilename(file.getOriginalFilename());
        String suffix = extractSuffix(originalfileName);
        validateUploadFile(file, suffix);
        // 二期前端上传统一走一期文件服务，返回的 ossId/url 同步写入二期 sys_oss
        if (phase1AuthProperties.isEnabled()) {
            HttpServletRequest request = ServletUtils.getRequest();
            if (request != null) {
                // 上传总超时从进入上传服务开始计时，使本地校验/读取文件也计入 15s 窗口
                long uploadDeadline = System.currentTimeMillis()
                    + Math.max(phase1AuthProperties.getUploadTimeoutMs(), 500L);
                return uploadFromPhase1(file, request, originalfileName, suffix, uploadDeadline);
            }
        }
        OssClient storage = OssFactory.instance();
        UploadResult uploadResult;
        try {
            uploadResult = storage.uploadSuffix(file.getBytes(), suffix, file.getContentType());
        } catch (IOException e) {
            throw new ServiceException("上传文件读取失败");
        }
        SysOssExt ext1 = new SysOssExt();
        ext1.setFileSize(file.getSize());
        ext1.setContentType(file.getContentType());
        // 保存文件信息
        return buildResultEntity(originalfileName, suffix, storage.getConfigKey(), uploadResult, ext1);
    }

    /**
     * 上传文件到对象存储服务，并保存文件信息到数据库
     *
     * @param file 要上传的文件对象
     * @return 上传成功后的 SysOssVo 对象，包含文件信息
     */
    @Override
    public SysOssVo upload(File file) {
        if (ObjectUtil.isNull(file) || !file.isFile() || file.length() <= 0) {
            throw new ServiceException("上传文件不能为空");
        }
        String originalfileName = file.getName();
        String suffix = StringUtils.substring(originalfileName, originalfileName.lastIndexOf("."), originalfileName.length());
        OssClient storage = OssFactory.instance();
        long length = file.length();
        UploadResult uploadResult = storage.uploadSuffix(file, suffix);
        SysOssExt ext1 = new SysOssExt();
        ext1.setFileSize(length);
        // 保存文件信息
        return buildResultEntity(originalfileName, suffix, storage.getConfigKey(), uploadResult, ext1);
    }

    @NotNull
    private SysOssVo buildResultEntity(String originalfileName, String suffix, String configKey, UploadResult uploadResult, SysOssExt ext1) {
        SysOss oss = new SysOss();
        oss.setUrl(uploadResult.getUrl());
        oss.setFileSuffix(suffix);
        oss.setFileName(uploadResult.getFilename());
        oss.setOriginalName(originalfileName);
        oss.setService(configKey);
        oss.setExt1(JsonUtils.toJsonString(ext1));
        baseMapper.insert(oss);
        SysOssVo sysOssVo = MapstructUtils.convert(oss, SysOssVo.class);
        return this.matchingUrl(sysOssVo);
    }

    /**
     * 删除OSS对象存储
     *
     * @param ids     OSS对象ID串
     * @param isValid 判断是否需要校验
     * @return 结果
     */
    @Override
    public Boolean deleteWithValidByIds(Collection<Long> ids, Boolean isValid) {
        if (ObjectUtil.isEmpty(ids)) {
            return false;
        }
        List<SysOss> list = baseMapper.selectByIds(ids);
        if (ObjectUtil.isEmpty(list)) {
            throw new ServiceException("文件不存在或已删除", 404);
        }
        HttpServletRequest request = ServletUtils.getRequest();
        for (SysOss sysOss : list) {
            // 归属校验：仅上传人本人或具备删除权限的管理员可删
            checkDeletePermission(sysOss);
            if (PHASE1_OSS_SERVICE.equals(sysOss.getService())) {
                deleteFromPhase1(sysOss.getOssId(), request);
                continue;
            }
            OssClient storage = OssFactory.instance(sysOss.getService());
            storage.delete(sysOss.getUrl());
        }
        return baseMapper.deleteByIds(ids) > 0;
    }

    /**
     * 桶类型为 private 的URL 修改为临时URL时长为120s
     *
     * @param oss OSS对象
     * @return oss 匹配Url的OSS对象
     */
    private SysOssVo matchingUrl(SysOssVo oss) {
        // 一期文件已保存完整可访问 URL，不再查询二期对象存储配置
        if (PHASE1_OSS_SERVICE.equals(oss.getService())) {
            return oss;
        }
        OssClient storage = OssFactory.instance(oss.getService());
        // 仅修改桶类型为 private 的URL，临时URL时长为120s
        if (AccessPolicyType.PRIVATE == storage.getAccessPolicy()) {
            oss.setUrl(storage.createPresignedGetUrl(oss.getFileName(), Duration.ofSeconds(120)));
        }
        return oss;
    }

    /**
     * 调用一期 /resource/oss/upload 上传文件，并把一期返回的元数据同步到二期 sys_oss。
     */
    private SysOssVo uploadFromPhase1(MultipartFile file, HttpServletRequest request, String originalFileName,
                                      String suffix, long uploadDeadline) {
        long failFastMs = Math.max(phase1AuthProperties.getUploadFailFastMs(), 0L);
        if (failFastMs > 0 && System.currentTimeMillis() < phase1UploadBlockedUntil) {
            throw new ServiceException("文件服务暂时不可用，请稍后重试");
        }
        try {
            byte[] bytes = file.getBytes();
            long remainingMs = uploadDeadline - System.currentTimeMillis();
            if (remainingMs <= 0) {
                markPhase1UploadFailed(failFastMs);
                log.warn("调用一期文件上传接口超时(上传总耗时已达上限{}ms)", phase1AuthProperties.getUploadTimeoutMs());
                throw new ServiceException("文件服务响应超时，请稍后重试");
            }
            String boundary = "----Phase1Upload" + UUID.randomUUID().toString().replace("-", "");
            byte[] multipartBody = buildMultipartBody(boundary, originalFileName, bytes, file.getContentType());
            HttpHeaders phase1Headers = buildPhase1Headers(request);
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder(
                    URI.create(phase1AuthProperties.getBaseUrl() + "/resource/oss/upload"))
                .timeout(Duration.ofMillis(remainingMs))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(multipartBody));
            if (StringUtils.isNotBlank(phase1Headers.getFirst("Authorization"))) {
                requestBuilder.header("Authorization", phase1Headers.getFirst("Authorization"));
            }
            if (StringUtils.isNotBlank(phase1Headers.getFirst("clientid"))) {
                requestBuilder.header("clientid", phase1Headers.getFirst("clientid"));
            }
            if (StringUtils.isNotBlank(phase1Headers.getFirst("Client-Plat"))) {
                requestBuilder.header("Client-Plat", phase1Headers.getFirst("Client-Plat"));
            }
            // 上传阶段总超时：future.get 从发起请求（含请求体发送）开始计时，覆盖连接、写请求、读响应全过程
            CompletableFuture<HttpResponse<String>> future = phase1UploadHttpClient().sendAsync(
                requestBuilder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            HttpResponse<String> response;
            try {
                response = future.get(remainingMs, TimeUnit.MILLISECONDS);
            } catch (TimeoutException e) {
                future.cancel(true);
                markPhase1UploadFailed(failFastMs);
                log.warn("调用一期文件上传接口超时(上传总耗时已达上限{}ms)", phase1AuthProperties.getUploadTimeoutMs());
                throw new ServiceException("文件服务响应超时，请稍后重试");
            } catch (InterruptedException e) {
                future.cancel(true);
                Thread.currentThread().interrupt();
                log.warn("调用一期文件上传接口被中断");
                throw new ServiceException("文件服务暂时不可用，请稍后重试");
            } catch (ExecutionException e) {
                markPhase1UploadFailed(failFastMs);
                Throwable cause = e.getCause();
                boolean timeout = cause instanceof HttpTimeoutException;
                log.warn("调用一期文件上传接口{}: {}", timeout ? "超时" : "连接失败",
                    cause == null ? String.valueOf(e) : cause.toString());
                throw new ServiceException(timeout ? "文件服务响应超时，请稍后重试" : "文件服务暂时不可用，请稍后重试");
            }
            JsonNode root = parseJson(response.body());
            if (response.statusCode() < 200 || response.statusCode() >= 300 || root == null || root.path("code").asInt() != 200) {
                log.warn("一期文件上传返回失败, status={}, body={}", response.statusCode(), abbreviate(response.body()));
                throw new ServiceException("文件上传失败，请稍后重试");
            }
            JsonNode data = root.path("data");
            String ossIdText = data.path("ossId").asText("");
            String url = data.path("url").asText("");
            if (StringUtils.isBlank(ossIdText) || StringUtils.isBlank(url)) {
                log.warn("一期文件上传返回数据不完整: {}", abbreviate(response.body()));
                throw new ServiceException("文件上传失败，请稍后重试");
            }
            Long ossId = Long.valueOf(ossIdText);
            SysOss oss = new SysOss();
            oss.setOssId(ossId);
            oss.setUrl(url);
            oss.setFileName(fileNameFromUrl(url, originalFileName));
            oss.setOriginalName(data.path("fileName").asText(originalFileName));
            oss.setFileSuffix(suffix);
            oss.setService(PHASE1_OSS_SERVICE);
            SysOssExt ext = new SysOssExt();
            ext.setFileSize(file.getSize());
            ext.setContentType(file.getContentType());
            oss.setExt1(JsonUtils.toJsonString(ext));
            upsertPhase1Oss(oss);
            phase1UploadBlockedUntil = 0L;
            return MapstructUtils.convert(oss, SysOssVo.class);
        } catch (ServiceException e) {
            throw e;
        } catch (Exception e) {
            log.error("调用一期文件上传接口失败: {}", e.toString());
            throw new ServiceException("文件上传失败，请稍后重试");
        }
    }

    private void markPhase1UploadFailed(long failFastMs) {
        if (failFastMs > 0) {
            phase1UploadBlockedUntil = System.currentTimeMillis() + failFastMs;
        }
    }

    private HttpClient phase1UploadHttpClient() {
        HttpClient client = phase1UploadHttpClient;
        if (client == null) {
            synchronized (this) {
                client = phase1UploadHttpClient;
                if (client == null) {
                    client = HttpClient.newBuilder()
                        .connectTimeout(Duration.ofMillis(Math.max(phase1AuthProperties.getConnectTimeoutMs(), 100L)))
                        .version(HttpClient.Version.HTTP_1_1)
                        .followRedirects(HttpClient.Redirect.NEVER)
                        .build();
                    phase1UploadHttpClient = client;
                }
            }
        }
        return client;
    }

    /**
     * 构造 multipart/form-data 请求体，字段名 file，与一期 /resource/oss/upload 契约一致。
     */
    private byte[] buildMultipartBody(String boundary, String originalFileName, byte[] bytes, String contentType) throws IOException {
        String fileName = StringUtils.isBlank(originalFileName) ? "file" : originalFileName;
        fileName = fileName.replace("\r", "").replace("\n", "").replace("\\", "\\\\").replace("\"", "\\\"");
        String partContentType = StringUtils.isBlank(contentType)
            ? MediaType.APPLICATION_OCTET_STREAM_VALUE : contentType.replace("\r", "").replace("\n", "");
        ByteArrayOutputStream out = new ByteArrayOutputStream(bytes.length + 512);
        String header = "--" + boundary + "\r\n"
            + "Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"\r\n"
            + "Content-Type: " + partContentType + "\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        out.write(bytes);
        out.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        return out.toByteArray();
    }

    /**
     * 一期文件下载/预览：按 ossId 转发到一期，透传认证头。
     */
    private void proxyPhase1File(SysOssVo oss, HttpServletResponse response, boolean attachment) throws IOException {
        HttpServletRequest request = ServletUtils.getRequest();
        if (request == null) {
            throw new ServiceException("文件服务暂时不可用，请稍后重试");
        }
        String path = (attachment ? "/resource/oss/download/" : "/resource/oss/preview/") + oss.getOssId();
        try {
            ResponseEntity<byte[]> upstream = restTemplate(phase1AuthProperties.getReadTimeoutMs()).exchange(
                URI.create(phase1AuthProperties.getBaseUrl() + path),
                HttpMethod.GET, new HttpEntity<>(buildPhase1Headers(request)), byte[].class);
            byte[] body = upstream.getBody();
            if (!upstream.getStatusCode().is2xxSuccessful() || body == null || isPhase1ErrorPayload(body)) {
                log.warn("一期文件{}返回失败, ossId={}, status={}, body={}", attachment ? "下载" : "预览", oss.getOssId(),
                    upstream.getStatusCode(), body == null ? "" : abbreviate(new String(body, StandardCharsets.UTF_8)));
                throw new ServiceException(attachment ? "文件下载失败，请稍后重试" : "文件预览失败，请稍后重试");
            }
            MediaType contentType = upstream.getHeaders().getContentType();
            response.setContentType(contentType != null ? contentType.toString() : MediaType.APPLICATION_OCTET_STREAM_VALUE);
            writeInlineOrAttachmentHeader(response, oss.getOriginalName(), attachment);
            response.setHeader("X-Content-Type-Options", "nosniff");
            response.setContentLengthLong(body.length);
            response.getOutputStream().write(body);
            response.getOutputStream().flush();
        } catch (ServiceException e) {
            throw e;
        } catch (ResourceAccessException e) {
            log.warn("调用一期文件{}接口超时/连接失败, ossId={}: {}", attachment ? "下载" : "预览", oss.getOssId(), e.getMessage());
            throw new ServiceException(attachment ? "文件下载失败，请稍后重试" : "文件预览失败，请稍后重试");
        } catch (IOException e) {
            throw e;
        } catch (Exception e) {
            log.warn("调用一期文件{}接口失败, ossId={}: {}", attachment ? "下载" : "预览", oss.getOssId(), e.toString());
            throw new ServiceException(attachment ? "文件下载失败，请稍后重试" : "文件预览失败，请稍后重试");
        }
    }

    /**
     * 转发删除请求到一期文件服务；一期删除失败时保留二期元数据，避免本地账实不符。
     */
    private void deleteFromPhase1(Long ossId, HttpServletRequest request) {
        if (request == null) {
            throw new ServiceException("删除文件失败，请稍后重试");
        }
        try {
            ResponseEntity<String> response = restTemplate(phase1AuthProperties.getReadTimeoutMs()).exchange(
                URI.create(phase1AuthProperties.getBaseUrl() + "/resource/oss/" + ossId),
                HttpMethod.PUT, new HttpEntity<>(buildPhase1Headers(request)), String.class);
            JsonNode root = parseJson(response.getBody());
            boolean ok = response.getStatusCode().is2xxSuccessful() && (root == null || root.path("code").asInt(200) == 200);
            if (!ok) {
                log.warn("一期文件删除返回失败, ossId={}, status={}, body={}", ossId, response.getStatusCode(), abbreviate(response.getBody()));
                throw new ServiceException("删除文件失败，请稍后重试");
            }
        } catch (ServiceException e) {
            throw e;
        } catch (Exception e) {
            log.warn("调用一期文件删除接口失败, ossId={}: {}", ossId, e.toString());
            throw new ServiceException("删除文件失败，请稍后重试");
        }
    }

    /**
     * 先查二期 sys_oss，查不到时按 ossId 调用一期查询接口补齐。
     * 前端直传一期后，业务附件/URL 回显需要靠这里拿到一期文件元数据。
     */
    private SysOssVo loadOssVo(Long ossId) {
        SysOssVo vo = SpringUtils.getAopProxy(this).getById(ossId);
        if (ObjectUtil.isNotNull(vo)) {
            return vo;
        }
        return getPhase1Oss(ossId);
    }

    private SysOssVo getPhase1Oss(Long ossId) {
        if (!phase1AuthProperties.isEnabled() || ossId == null) {
            return null;
        }
        HttpServletRequest request = ServletUtils.getRequest();
        if (request == null) {
            return null;
        }
        try {
            ResponseEntity<String> response = restTemplate(phase1AuthProperties.getReadTimeoutMs()).exchange(
                URI.create(phase1AuthProperties.getBaseUrl() + "/resource/oss/listByIds/" + ossId),
                HttpMethod.GET, new HttpEntity<>(buildPhase1Headers(request)), String.class);
            JsonNode root = parseJson(response.getBody());
            if (!response.getStatusCode().is2xxSuccessful() || root == null || root.path("code").asInt() != 200) {
                return null;
            }
            JsonNode data = root.path("data");
            JsonNode node = data.isArray() && data.size() > 0 ? data.get(0) : (data.isObject() ? data : null);
            if (node == null) {
                return null;
            }
            SysOssVo vo = new SysOssVo();
            vo.setOssId(node.path("ossId").asLong(ossId));
            vo.setUrl(node.path("url").asText(null));
            vo.setFileName(node.path("fileName").asText(null));
            vo.setOriginalName(node.path("originalName").asText(null));
            vo.setFileSuffix(node.path("fileSuffix").asText(null));
            vo.setService(PHASE1_OSS_SERVICE);
            syncPhase1Oss(vo);
            return vo;
        } catch (Exception e) {
            log.warn("调用一期文件查询接口失败, ossId={}: {}", ossId, e.toString());
            return null;
        }
    }

    private void syncPhase1Oss(SysOssVo vo) {
        if (baseMapper.selectById(vo.getOssId()) != null) {
            return;
        }
        SysOss oss = new SysOss();
        oss.setOssId(vo.getOssId());
        oss.setUrl(vo.getUrl());
        oss.setFileName(vo.getFileName());
        oss.setOriginalName(StringUtils.defaultIfBlank(vo.getOriginalName(), vo.getFileName()));
        oss.setFileSuffix(vo.getFileSuffix());
        oss.setService(PHASE1_OSS_SERVICE);
        upsertPhase1Oss(oss);
    }

    private void upsertPhase1Oss(SysOss oss) {
        try {
            if (baseMapper.selectById(oss.getOssId()) == null) {
                baseMapper.insert(oss);
            } else {
                baseMapper.updateById(oss);
            }
        } catch (DuplicateKeyException e) {
            baseMapper.updateById(oss);
        }
    }

    /**
     * 删除归属校验：仅上传人本人或具备 system:oss:remove 权限的管理员可删除。
     */
    private void checkDeletePermission(SysOss sysOss) {
        Long userId;
        try {
            if (!LoginHelper.isLogin()) {
                return;
            }
            userId = LoginHelper.getUserId();
        } catch (Exception e) {
            return;
        }
        if (userId == null || LoginHelper.isSuperAdmin(userId)) {
            return;
        }
        try {
            if (StpUtil.hasPermission("system:oss:remove")) {
                return;
            }
        } catch (Exception ignored) {
        }
        if (sysOss.getCreateBy() != null && sysOss.getCreateBy().equals(userId)) {
            return;
        }
        throw new ServiceException("无权删除该文件");
    }

    /**
     * 清洗客户端文件名：去除路径、控制字符与 ".."，并限制长度。
     */
    private String sanitizeFilename(String raw) {
        String name = raw == null ? "" : raw.replace('\\', '/');
        int slash = name.lastIndexOf('/');
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.replaceAll("[\\p{Cntrl}]", "").trim();
        while (name.contains("..")) {
            name = name.replace("..", ".");
        }
        if (name.isBlank() || ".".equals(name)) {
            name = "file";
        }
        if (name.length() > 120) {
            int dot = name.lastIndexOf('.');
            String ext = dot > 0 ? name.substring(dot) : "";
            name = name.substring(0, Math.max(1, 120 - ext.length())) + ext;
        }
        return name;
    }

    private String extractSuffix(String name) {
        int dot = name.lastIndexOf('.');
        if (dot < 0 || dot == name.length() - 1) {
            return "";
        }
        return name.substring(dot).toLowerCase(Locale.ROOT);
    }

    /**
     * 上传文件校验：扩展名白名单 + 常见文件魔数校验。
     */
    private void validateUploadFile(MultipartFile file, String suffix) {
        if (suffix.isEmpty() || !ALLOWED_SUFFIXES.contains(suffix)) {
            throw new ServiceException("不支持的文件类型");
        }
        byte[] head = new byte[12];
        int n;
        try (InputStream in = file.getInputStream()) {
            n = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new ServiceException("读取上传文件失败");
        }
        boolean ok;
        switch (suffix) {
            case ".jpg", ".jpeg" -> ok = startsWith(head, n, 0xFF, 0xD8, 0xFF);
            case ".png" -> ok = startsWith(head, n, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A);
            case ".gif" -> ok = startsWithAscii(head, n, "GIF8");
            case ".pdf" -> ok = startsWithAscii(head, n, "%PDF");
            case ".zip", ".docx", ".xlsx", ".pptx", ".ofd" -> ok = startsWith(head, n, 0x50, 0x4B, 0x03, 0x04)
                || startsWith(head, n, 0x50, 0x4B, 0x05, 0x06);
            case ".rar" -> ok = startsWithAscii(head, n, "Rar!");
            case ".7z" -> ok = startsWith(head, n, 0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C);
            case ".doc", ".xls", ".ppt" -> ok = startsWith(head, n, 0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1);
            case ".bmp" -> ok = startsWithAscii(head, n, "BM");
            case ".webp" -> ok = n >= 12 && startsWithAscii(head, n, "RIFF")
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P';
            case ".gz" -> ok = startsWith(head, n, 0x1F, 0x8B);
            case ".mp4" -> ok = n >= 8 && head[4] == 'f' && head[5] == 't' && head[6] == 'y' && head[7] == 'p';
            case ".mp3" -> ok = startsWithAscii(head, n, "ID3") || startsWith(head, n, 0xFF, 0xFB)
                || startsWith(head, n, 0xFF, 0xF3);
            case ".wav" -> ok = startsWithAscii(head, n, "RIFF");
            default -> ok = true;
        }
        if (!ok) {
            throw new ServiceException("文件内容与扩展名不匹配，请检查文件");
        }
    }

    private boolean startsWith(byte[] data, int len, int... magic) {
        if (len < magic.length) {
            return false;
        }
        for (int i = 0; i < magic.length; i++) {
            if ((data[i] & 0xFF) != magic[i]) {
                return false;
            }
        }
        return true;
    }

    private boolean startsWithAscii(byte[] data, int len, String magic) {
        if (len < magic.length()) {
            return false;
        }
        for (int i = 0; i < magic.length(); i++) {
            if (data[i] != (byte) magic.charAt(i)) {
                return false;
            }
        }
        return true;
    }

    private void writeInlineOrAttachmentHeader(HttpServletResponse response, String originalName, boolean attachment) {
        String name = StringUtils.defaultIfBlank(originalName, "file");
        ContentDisposition cd = (attachment ? ContentDisposition.attachment() : ContentDisposition.inline())
            .filename(name, StandardCharsets.UTF_8).build();
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, cd.toString());
    }

    private JsonNode parseJson(String body) {
        if (StringUtils.isBlank(body)) {
            return null;
        }
        try {
            return JsonUtils.getObjectMapper().readTree(body);
        } catch (Exception e) {
            return null;
        }
    }

    private boolean isPhase1ErrorPayload(byte[] body) {
        if (body == null || body.length == 0 || body[0] != '{') {
            return false;
        }
        try {
            JsonNode root = JsonUtils.getObjectMapper().readTree(body);
            return root != null && root.has("code") && root.has("msg") && root.path("code").asInt(200) != 200;
        } catch (Exception e) {
            return false;
        }
    }

    private String abbreviate(String value) {
        if (value == null) {
            return "";
        }
        return value.length() > 300 ? value.substring(0, 300) + "..." : value;
    }

    private HttpHeaders buildPhase1Headers(HttpServletRequest request) {
        HttpHeaders headers = new HttpHeaders();
        String authorization = phase1AuthProperties.getServiceToken();
        if (StringUtils.isBlank(authorization)) {
            authorization = request.getHeader("Authorization");
        }
        if (StringUtils.isNotBlank(authorization)) {
            headers.set("Authorization", authorization);
        }
        String clientId = request.getHeader("clientid");
        if (StringUtils.isBlank(clientId)) {
            clientId = phase1AuthProperties.getClientId();
        }
        headers.set("clientid", clientId);
        String plat = request.getHeader("Client-Plat");
        if (StringUtils.isNotBlank(plat)) {
            headers.set("Client-Plat", plat);
        }
        return headers;
    }

    private RestTemplate restTemplate(long readTimeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout((int) Math.max(phase1AuthProperties.getConnectTimeoutMs(), 100));
        factory.setReadTimeout((int) Math.max(readTimeoutMs, 500));
        return new RestTemplate(factory);
    }

    private String fileNameFromUrl(String url, String fallback) {
        try {
            String path = URI.create(url).getPath();
            int index = path.lastIndexOf('/');
            if (index >= 0 && index + 1 < path.length()) {
                return path.substring(index + 1);
            }
        } catch (Exception ignored) {
        }
        return fallback;
    }
}
