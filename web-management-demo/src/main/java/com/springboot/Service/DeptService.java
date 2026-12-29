package com.springboot.Service;

import com.springboot.pojo.Dept;

import java.util.List;

public interface DeptService {
    List<Dept> findAll();

    void deleteById(Integer id);

    void insert(Dept dept);

    void update(Dept dept);

    Dept selectListById(Dept dept);

}
