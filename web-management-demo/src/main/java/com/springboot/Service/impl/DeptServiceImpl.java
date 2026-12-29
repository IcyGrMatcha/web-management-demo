package com.springboot.Service.impl;

import com.springboot.Service.DeptService;
import com.springboot.mapper.DeptMapper;
import com.springboot.pojo.Dept;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

//impl实现类
@Service//交给IOC容器管理
public class DeptServiceImpl implements DeptService {
    // 自动从 IOC 容器中注入 DeptMapper 实例
    @Autowired
    private DeptMapper deptMapper;
    @Override
    public List<Dept> findAll() {
        return deptMapper.findAll();
    }

    @Override
    public void deleteById(Integer id){
        deptMapper.deleteById(id);
    }

    @Override
    public void insert(Dept dept) {
        dept.setCreateDate(LocalDateTime.now());
        dept.setUpdateDate(LocalDateTime.now());
        deptMapper.insert(dept);
    }
    @Override
    public void update(Dept dept) {
        dept.setUpdateDate(LocalDateTime.now());
        deptMapper.update(dept);
    }

    @Override
    public Dept selectListById(Dept dept) {
        return deptMapper.selectListById(dept);
    }

}
