package com.springboot.mapper;


import com.springboot.pojo.Staff;
import com.springboot.pojo.StaffExpr;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface StaffExprMapper {
    void insertBatch(List<StaffExpr> exprList);

    void deleteByStaffIds (List<Integer> staffIds);

    List<StaffExpr> listByStaffId(Integer id);
}
