package org.dromara.common.security.config.properties;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 一期统一认证配置
 *
 * @author 蚂蚁
 */
@Data
@ConfigurationProperties(prefix = "phase1.auth")
public class Phase1AuthProperties {

    /**
     * 是否启用一期 token 校验
     */
    private boolean enabled = true;

    /**
     * 一期后端地址
     */
    private String baseUrl = "http://172.16.21.2:13003";

    /**
     * 一期获取用户信息接口路径
     */
    private String userInfoPath = "/system/user/getInfo";

    /**
     * 请求一期时使用的客户端ID（请求头未传 clientid 时兜底）
     */
    private String clientId = "e5cd7e4891bf95d1d19206ce24a7b32e";

    /**
     * 调用一期后端（如 OSS 代理）时使用的服务 Token（可选；不配置则仍透传当前请求 Authorization）
     */
    private String serviceToken = "";

    /**
     * 连接超时时间（毫秒）
     */
    private long connectTimeoutMs = 3000;

    /**
     * 读取超时时间（毫秒），用于一期 token 校验、OSS 元数据查询、下载/预览/删除
     */
    private long readTimeoutMs = 5000;

    /**
     * 调用一期文件上传接口的总超时时间（毫秒），覆盖连接、发送请求体、读取响应全过程
     */
    private long uploadTimeoutMs = 15000;

    /**
     * 一期上传接口超时/连接失败后的快速失败熔断时长（毫秒），0 表示关闭
     */
    private long uploadFailFastMs = 15000;

}
