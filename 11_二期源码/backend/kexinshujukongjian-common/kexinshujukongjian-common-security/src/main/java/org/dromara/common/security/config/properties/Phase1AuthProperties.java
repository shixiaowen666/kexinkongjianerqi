package org.dromara.common.security.config.properties;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.LinkedHashMap;
import java.util.Map;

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
     * 连接超时时间（毫秒）
     */
    private long connectTimeoutMs = 3000;

    /**
     * 读取超时时间（毫秒）
     */
    private long readTimeoutMs = 5000;

    /**
     * 一期角色 key 到二期本地角色 key 的映射
     */
    private Map<String, String> roleMapping = new LinkedHashMap<>();

    /**
     * 一期角色未命中映射时使用的二期默认角色 key
     */
    private String defaultRoleKey = "ts_portal_user";

}
