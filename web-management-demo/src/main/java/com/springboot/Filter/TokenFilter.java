package com.springboot.Filter;

import com.springboot.Utils.CurrentHolder;
import com.springboot.Utils.JwtUtils;
import io.jsonwebtoken.Claims;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;

import java.io.IOException;

@Slf4j
@WebFilter(urlPatterns = "/*")
public class TokenFilter implements Filter {

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain filterChain) throws IOException, ServletException {

        //转化类型
        HttpServletRequest request = (HttpServletRequest) servletRequest;
        HttpServletResponse response = (HttpServletResponse) servletResponse;

        //1.获取请求路径
        String requestURI = request.getRequestURI();
        // 静态登录页必须先能加载；只放行前端入口和明确的静态资源，不放行业务 API。
        if (isPublicNoTokenRequest(requestURI)) {
            filterChain.doFilter(request,response);
            return;
        }
        //3.获取请求头的token
        String token = request.getHeader("token");
        //4.判断Token是否存在，不存在则返回错误信息

        if(token == null || token.isEmpty()){
            log.info("令牌为空，响应401");
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }
        //5.校验令牌，通过则放行
        try {
            Claims claims = JwtUtils.parseTokens(token);
            Integer staffId = Integer.valueOf(claims.get("id").toString());
            CurrentHolder.setCurrentId(staffId);//把获取的id存入ThreadLocal线程
            log.info("当前登录的员工id是：{},并将其存入TreadLocal",staffId);
        } catch (Exception e){
            log.info("令牌非法，响应401");
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }
        log.info("令牌合法");
        filterChain.doFilter(request,response);
        //删除ThreadLocal里面的数据
        CurrentHolder.remove();
    }

    private boolean isPublicNoTokenRequest(String requestURI) {
        return "/login".equals(requestURI)
                || "/".equals(requestURI)
                || "/index.html".equals(requestURI)
                || "/app.js".equals(requestURI)
                || "/api.js".equals(requestURI)
                || "/styles.css".equals(requestURI)
                || requestURI.startsWith("/images/");
    }
}
