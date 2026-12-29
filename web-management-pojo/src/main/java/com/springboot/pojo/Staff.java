package com.springboot.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;


@Data
@AllArgsConstructor
@NoArgsConstructor
public class Staff {
    private Integer id;
    private String name;
    private String username;
    private String account;
    private Integer gender;
    private String nativePlace;
    private Integer department;
    private Integer salary;
    private String image;
    private LocalDate entryDate;
    private LocalDateTime createDate;
    private LocalDateTime updateDate;

    private Integer deptId;
    private String deptName;

    private List<StaffExpr> exprList;
}
