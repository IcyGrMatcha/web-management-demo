package com.springboot.Service.impl;


import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.springboot.Service.StudentService;
import com.springboot.mapper.StudentMapper;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.Student;
import com.springboot.pojo.StudentQueryDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class StudentServiceImpl implements StudentService {

    @Autowired
    private StudentMapper studentMapper;

    @Override
    public PageResult<Student> page(StudentQueryDTO query) {
        PageHelper.startPage(query.getPage(),query.getPageSize());
        List<Student> studentList = studentMapper.page(query);
        Page<Student> p = (Page<Student>)studentList;
        return new PageResult<Student>(p.getTotal(),p.getResult());
    }

    @Override
    public void delete(List<Integer> ids) {
        studentMapper.deleteByStudentIds(ids);
    }

    @Override
    public void insert(Student student) {
        studentMapper.insert(student);
    }

    @Override
    public void updateById(Student student) {
        student.setUpdateTime(LocalDateTime.now());
        studentMapper.updateById(student);
    }

    @Override
    public Student select(Integer id) {
        Student student = studentMapper.selectById(id);
        return student;
    }


}
