package com.springboot.Service;

import com.springboot.pojo.LoginInfo;
import com.springboot.pojo.LoginRequest;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.Staff;
import com.springboot.pojo.StaffQueryDTO;

import java.util.List;
import java.util.Map;


public interface StaffService {
    PageResult<Staff> page(StaffQueryDTO query);

    void insert(Staff staff);

    void delete(List<Integer> ids);

    Staff getInfo(Integer id);

    void update(Staff staff);

    List<Staff> list();

    List<Map<String, Object>> countStaWorkData();

    LoginInfo login(LoginRequest loginRequest);
}
