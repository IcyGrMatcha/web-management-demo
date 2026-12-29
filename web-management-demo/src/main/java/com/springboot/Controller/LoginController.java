package com.springboot.Controller;


import com.springboot.Service.StaffService;
import com.springboot.pojo.LoginInfo;
import com.springboot.pojo.LoginRequest;
import com.springboot.pojo.Result;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
public class LoginController {

    @Autowired
    private StaffService staffService;

    @PostMapping("/login")
    public Result login(@RequestBody LoginRequest loginRequest){
        log.info("登录请求，用户名: {}",loginRequest.getUsername());
        LoginInfo info = staffService.login(loginRequest);
        if(info != null)
            return Result.Success(info);
        return Result.error("用户名或密码错误");
    }
}
