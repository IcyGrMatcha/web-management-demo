package com.springboot.mapper;

import com.springboot.pojo.Student;
import com.springboot.pojo.StudentQueryDTO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface StudentMapper {

    void deleteByStudentIds(@Param("ids") List<Integer> ids);

    void setClassIdToZeroByClassIds(@Param("ids") List<Integer> ids);

    List<Student> page(StudentQueryDTO query);

    void insert(Student student);

    void updateById(Student student);

    Student selectById(Integer id);
}
