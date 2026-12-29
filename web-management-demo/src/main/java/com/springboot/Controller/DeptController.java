package com.springboot.Controller;

import com.springboot.Service.DeptService;
import com.springboot.anno.Log;
import com.springboot.pojo.Dept;
import com.springboot.pojo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController // 将该类标记为 REST 控制器，返回值会直接写入 HTTP 响应体，请求处理类
public class DeptController {

    @Autowired//@Autowired 是 Spring 的依赖注入注解
    private DeptService deptService;

    //@RequestMapping(value = "/depts",method = POST)//指定方法请求路径
    @PostMapping("/depts/lists")
    public Result selectLists(){
        System.out.println("查询全部的部门数据");
        List<Dept> deptList = deptService.findAll();
        return Result.Success(deptList);
    }
    @Log
    @DeleteMapping("/depts/delete")
    public Result delete(Integer id){//要求形参的格式与数据库名称一致
        System.out.println("根据ID删除部门：" + id);
        deptService.deleteById(id);
        return Result.success();
    }
    @Log
    @PostMapping("/depts/insert")
    public Result insert(@RequestBody Dept dept){//@RequestBody 用于将请求体中的 JSON 数据转换为 Java 对象
        System.out.println("添加部门" + dept);
        deptService.insert(dept);
        return Result.success();
    }
    @Log
    @PutMapping("depts/update")
    public Result update(@RequestBody Dept dept){
        System.out.println("更改信息" + dept);
        deptService.update(dept);
        return Result.success();
    }
    @PostMapping("/depts/list")
    public Result selectListBId(@RequestBody Dept dept){
        System.out.println("根据ID查询信息" + dept);
        Dept ResDept = deptService.selectListById(dept);
        return Result.Success(ResDept);
    }
}
