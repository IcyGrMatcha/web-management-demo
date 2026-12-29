package com.springboot.Utils;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.Map;

public class JwtUtils {
    private static final SecretKey key = loadKey();

    private static SecretKey loadKey() {
        String secret = System.getenv("JWT_SECRET");
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("请配置 JWT_SECRET 环境变量");
        }
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
    }

    public static String GenerateTokens(String subject, Map<String,Object> claims){
        String jwt = Jwts.builder()
                .subject(subject)//设置标准字段 sub，一般表示令牌主题或用户 ID。
                .signWith(key)//使用密钥对内容签名，防止别人篡改
                .claims(claims)
                .expiration(new Date(System.currentTimeMillis() + 3600 * 1000))//设置过期时间
                .compact();//完成构建并生成最终的字符串形式 JWT。
        return jwt;
    }
    public static Claims parseTokens(String token) {
        return Jwts.parser()                 // 创建 JWT 解析器
                .verifyWith(key)             // 指定验证签名用的密钥
                .build()                     // 构建解析器
                .parseSignedClaims(token)     // 解析令牌并验证签名、有效期
                .getPayload();               // 获取载荷中的 Claims
    }

}
