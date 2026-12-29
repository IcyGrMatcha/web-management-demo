package com.springboot.Controller;


import com.springboot.Service.ClazzService;
import com.springboot.pojo.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ClazzController {

    @Autowired
    private ClazzService clazzService;

    @PostMapping("/clazzs/list")
    public Result list(@ModelAttribute ClazzQueryDTO query) {
        PageResult<Clazz> pageResult = clazzService.page(query);
        return Result.Success(pageResult);
    }

    @PostMapping("/clazzs/insert")
    public Result insert(@RequestBody Clazz clazz) {
        clazzService.insert(clazz);
        return Result.success();
    }

    @DeleteMapping("/clazzs/delete")
    public Result delete(@RequestParam List<Integer> ids) {
        clazzService.delete(ids);
        return Result.success();
    }

    @PostMapping("/clazzs/selectById")
    public Result selectById(@RequestParam Integer id){
        Clazz clazz = clazzService.selectById(id);
        return Result.Success(clazz);
    }
    @PutMapping("/clazzs/update")
    public Result update(@RequestBody Clazz clazz){
        clazzService.updateById(clazz);
        return Result.success();
    }
    @PostMapping("/clazzs/listById")
    public Result listById(){
        List<Clazz> clazzList = clazzService.list();
        return Result.Success(clazzList);
    }

    @PostMapping("/clazzs/count")
    public Result count(){
        List<StuCountData> stuCountData = clazzService.count();
        return Result.Success(stuCountData);
    }

}