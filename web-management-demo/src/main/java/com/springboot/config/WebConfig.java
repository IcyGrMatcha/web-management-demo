package com.springboot.config;


import com.springboot.Interceptor.TokenInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Autowired
    private TokenInterceptor tokenInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
       registry.addInterceptor(tokenInterceptor)
               .addPathPatterns("/**") // 默认拦截所有业务请求
              // 登录页和静态文件在登录前也必须能访问；业务接口仍由拦截器校验令牌。
              .excludePathPatterns(
                      "/login",
                      "/",
                      "/index.html",
                      "/app.js",
                      "/api.js",
                      "/styles.css",
                      "/images/**"
              );
    }
}
