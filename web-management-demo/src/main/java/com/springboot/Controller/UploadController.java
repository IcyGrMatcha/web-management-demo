package com.springboot.Controller;


import com.springboot.pojo.Result;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.util.UUID;

@RestController
public class UploadController {
    @PostMapping("/upload")
    public Result upload(String name, Integer age, MultipartFile file) throws IOException {
        String originalFileName = file.getOriginalFilename();

        //新的文件名
        String extension  = originalFileName.substring(originalFileName.lastIndexOf("."));
        String newFilename = UUID.randomUUID().toString() + extension;


        file.transferTo(new File("D:/Pictures/" + originalFileName));
        return Result.success();
    }
}
