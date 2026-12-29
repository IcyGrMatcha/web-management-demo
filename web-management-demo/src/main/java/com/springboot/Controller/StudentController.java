package com.springboot.Controller;


import com.springboot.Service.StudentService;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.Result;
import com.springboot.pojo.Student;
import com.springboot.pojo.StudentQueryDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class StudentController {

    @Autowired
    private StudentService studentService;

    @PostMapping("/stus/page")
    public Result page(@ModelAttribute StudentQueryDTO query){
        PageResult<Student> pageResult = studentService.page(query);
        return Result.Success(pageResult);
    }

    @DeleteMapping("/stus/delete")
    public Result delete(@RequestParam List<Integer> ids){
        studentService.delete(ids);
        return Result.success();
    }
    @PostMapping("/stus/insert")
    public Result insert(@RequestBody Student student){
        studentService.insert(student);
        return Result.success();
    }
    @PutMapping("/stus/update")
    public Result update(@RequestBody Student student){
        studentService.updateById(student);
        return Result.success();
    }

    @PostMapping("/stus/select")
    public Result selectById(@RequestParam Integer id){
        Student student = studentService.select(id);
        return Result.Success(student);
    }

}
