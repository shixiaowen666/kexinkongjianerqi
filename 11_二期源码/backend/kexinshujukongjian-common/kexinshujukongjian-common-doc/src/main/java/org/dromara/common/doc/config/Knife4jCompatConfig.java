package org.dromara.common.doc.config;

import com.github.xiaoymin.knife4j.core.conf.GlobalConstants;
import com.github.xiaoymin.knife4j.spring.configuration.Knife4jAutoConfiguration;
import com.github.xiaoymin.knife4j.spring.configuration.Knife4jProperties;
import com.github.xiaoymin.knife4j.spring.configuration.Knife4jSetting;
import com.github.xiaoymin.knife4j.spring.extension.Knife4jOpenApiCustomizer;
import com.github.xiaoymin.knife4j.spring.extension.OpenApiExtensionResolver;
import io.swagger.v3.oas.models.OpenAPI;
import org.springdoc.core.configuration.SpringDocConfiguration;
import org.springdoc.core.properties.SpringDocConfigProperties;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.HashMap;
import java.util.Map;

/**
 * 标题：      Knife4jCompatConfig
 * 功能：      Knife4j 4.5.0 接入本项目（springdoc 2.8.x + static-path-pattern=/static/**）的两处兼容处理
 * 说明：      ① Knife4j 4.5.0 编译期绑定 springdoc 2.3（SpringDocConfigProperties#getGroupConfigs 返回 List），
 *               springdoc 2.8 改为 Set，原生 Knife4jOpenApiCustomizer#addOrderExtension 运行时 NoSuchMethodError；
 *               本类先于 Knife4jAutoConfiguration 注册同类型 Bean，只保留文档扩展（setting / markdown），
 *               放弃 @ApiSupport 的 tag 排序增强（本项目未使用）。
 *             ② application.yml 的 spring.mvc.static-path-pattern=/static/** 使 META-INF/resources 下的 doc.html / webjars
 *               不再映射到根路径，这里显式补 /doc.html 与 /webjars/** 的资源处理器。
 *             生产关闭：knife4j.production=true（JakartaProductionSecurityFilter 拦 doc.html 与 api-docs）。
 * 当前版本：   1.0
 * 创建信息：   AI研发（架构师） 2026-12-14
 * 修改记录：   2026-12-14 新建（用户要求：引入 Knife4j）
 *
 * @author 蚂蚁
 */
@AutoConfiguration(before = {SpringDocConfiguration.class, Knife4jAutoConfiguration.class})
@ConditionalOnProperty(name = "knife4j.enable", havingValue = "true")
public class Knife4jCompatConfig {

    /**
     * 覆盖 Knife4j 原生 OpenApiCustomizer（@ConditionalOnMissingBean 按类型匹配）
     */
    @Bean
    public Knife4jOpenApiCustomizer knife4jOpenApiCustomizer(Knife4jProperties knife4jProperties,
                                                           SpringDocConfigProperties docProperties) {
        return new SafeKnife4jOpenApiCustomizer(knife4jProperties, docProperties);
    }

    /**
     * doc.html 与 webjars 静态资源映射（static-path-pattern 非默认时必需）
     */
    @Bean
    public WebMvcConfigurer knife4jResourceConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addResourceHandlers(ResourceHandlerRegistry registry) {
                registry.addResourceHandler("/doc.html")
                    .addResourceLocations("classpath:/META-INF/resources/");
                registry.addResourceHandler("/webjars/**")
                    .addResourceLocations("classpath:/META-INF/resources/webjars/");
            }
        };
    }

    /**
     * 只做文档扩展注入，不调用与 springdoc 2.8 不兼容的 tag 排序逻辑
     */
    static class SafeKnife4jOpenApiCustomizer extends Knife4jOpenApiCustomizer {

        private final Knife4jProperties knife4jProperties;

        SafeKnife4jOpenApiCustomizer(Knife4jProperties knife4jProperties, SpringDocConfigProperties docProperties) {
            super(knife4jProperties, docProperties);
            this.knife4jProperties = knife4jProperties;
        }

        @Override
        public void customise(OpenAPI openApi) {
            if (!knife4jProperties.isEnable()) {
                return;
            }
            Knife4jSetting setting = knife4jProperties.getSetting();
            OpenApiExtensionResolver resolver = new OpenApiExtensionResolver(setting, knife4jProperties.getDocuments());
            resolver.start();
            Map<String, Object> ext = new HashMap<>(4);
            ext.put(GlobalConstants.EXTENSION_OPEN_SETTING_NAME, setting);
            ext.put(GlobalConstants.EXTENSION_OPEN_MARKDOWN_NAME, resolver.getMarkdownFiles());
            openApi.addExtension(GlobalConstants.EXTENSION_OPEN_API_NAME, ext);
        }
    }
}
