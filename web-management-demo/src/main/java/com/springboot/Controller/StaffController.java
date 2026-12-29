package com.springboot.Controller;


import com.springboot.Service.StaffService;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.Staff;
import com.springboot.pojo.Result;
import com.springboot.pojo.StaffQueryDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class StaffController {

    @Autowired
    private StaffService staffService;

    @PostMapping("/staffs/page")
    public Result list(@ModelAttribute StaffQueryDTO query){
        PageResult<Staff> pageResult = staffService.page(query);
        return Result.Success(pageResult);
    }

    @PostMapping("/staffs/insert")
    public Result insert(@RequestBody Staff staff){//把 HTTP 请求正文（body）里的数据读取出来并转换成Java对象常用于接收JSON。
        staffService.insert(staff);
        return Result.success();
    }

    @DeleteMapping("/staffs/delete")
    public Result delete(@RequestParam List<Integer> ids){
        staffService.delete(ids);
        return Result.success();
    }

    @PostMapping("/staffs/getInfo")
    public Result selectByID(@RequestParam Integer id){
        Staff staff = staffService.getInfo(id);
        return Result.Success(staff);
    }
    //简单参数通常用 @RequestParam；JSON 对象通常用 @RequestBody。
    // @RequestParam 也能绑定表单里的普通字段，但不能直接把 JSON 请求体当成参数读取。
    @PutMapping("/staffs/update")
    public Result update(@RequestBody Staff staff){
        staffService.update(staff);
        return Result.success();
    }
    @PostMapping("/staffs/list")
    public Result list(){
        List<Staff> staffList = staffService.list();
        return Result.Success(staffList);
    }
    @PostMapping("/staffs/count")
    public Result count(){
        List<Map<String,Object>> countstaWorkData = staffService.countStaWorkData();
        return Result.Success(countstaWorkData);
    }
}
