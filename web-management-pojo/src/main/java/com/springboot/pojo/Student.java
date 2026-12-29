package com.springboot.pojo;


import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Student {
    private Integer id;
    private String name;
    private String no;
    private Integer gender;
    private String phone;
    private String address;
    private String degree;
    private LocalDate graduationDate;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
    private Integer classId;

    private String clazzName;
}
