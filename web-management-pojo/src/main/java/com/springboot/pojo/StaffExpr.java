package com.springboot.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;


@Data
@AllArgsConstructor
@NoArgsConstructor
public class StaffExpr {
    private Integer id;
    private String cpyname;
    private LocalDate begin;
    private LocalDate end;
    private String work;
    private Integer staffId;
}
