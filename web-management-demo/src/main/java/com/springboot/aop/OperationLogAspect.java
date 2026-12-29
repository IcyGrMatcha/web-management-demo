package com.springboot.aop;


import com.springboot.Utils.CurrentHolder;
import com.springboot.mapper.OperateLogMapper;
import com.springboot.pojo.OperateLog;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;
import java.util.Arrays;

@Slf4j
@Aspect
@Component
public class OperationLogAspect {

    @Autowired
    private OperateLogMapper operateLogMapper;//属性构造器

    @Around("@annotation(com.springboot.anno.Log)")//环绕通知
    public Object logOperation(ProceedingJoinPoint joinPoint) throws Throwable {
        long startTime = System.currentTimeMillis();
        //执行目标方法
        Object result = joinPoint.proceed();
        //计算耗时
        long endTime = System.currentTimeMillis();
        long costTime = endTime  - startTime;
        //构建日志实体
        OperateLog Olog = new OperateLog();
        Olog.setOperateEmpId(getCurrentUserId());
        Olog.setOperateTime(LocalDateTime.now());
        Olog.setClassName(joinPoint.getTarget().getClass().getName());
        Olog.setMethodName(joinPoint.getSignature().getName());
        Olog.setMethodParams(Arrays.toString(joinPoint.getArgs()));
        Olog.setReturnValue(result != null ? result.toString() : "void");//原始方法的返回值
        Olog.setCostTime(costTime);
        //操作日志
        log.info("记录操作日志：{}",Olog);
        operateLogMapper.insert(Olog);//把日志保存到数据库
        return result;
    }

    private Integer getCurrentUserId() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            throw new IllegalStateException("当前没有可用的 HTTP 请求上下文，无法获取操作人 ID");
        }

        String token = attributes.getRequest().getHeader("token");
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("请求头中缺少 token，无法获取操作人 ID");
        }

        // JWT 的 subject 保存用户 ID；解析时会同时校验令牌签名和有效期。
       Integer subject = CurrentHolder.getCurrentId();
        if (subject == null) {
            throw new IllegalStateException("JWT 中缺少用户 ID");
        }
        return subject;
        //ThreadLocal 是“每个线程各自保存一份数据”的容器,也就是线程的局部变量。这里的流程是：
        //1.TokenFilter 从 JWT 里取出员工 ID，通过 CurrentHolder.setCurrentId(staffId) 存到当前处理这个请求的线程。
        //2.请求继续执行时，OperationLogAspect 调用 CurrentHolder.getCurrentId()，就能拿到同一个员工 ID，不必在方法之间层层传参。
        //3.请求结束后，CurrentHolder.remove() 清除该线程里的值。服务器会重复使用线程，清理很重要，否则可能让后续请求读到上一个请求的 ID。
    }
}
