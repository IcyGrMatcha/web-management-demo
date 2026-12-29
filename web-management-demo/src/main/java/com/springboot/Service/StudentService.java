package com.springboot.Service;

import com.springboot.pojo.PageResult;
import com.springboot.pojo.Student;
import com.springboot.pojo.StudentQueryDTO;

import java.util.List;

public interface StudentService {
    PageResult<Student> page(StudentQueryDTO query);

    void delete(List<Integer> ids);

    void insert(Student student);

    void updateById(Student student);

    Student select(Integer id);
}
