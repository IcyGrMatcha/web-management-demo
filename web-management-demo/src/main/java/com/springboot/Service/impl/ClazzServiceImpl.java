package com.springboot.Service.impl;


import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.springboot.Service.ClazzService;
import com.springboot.mapper.ClazzMapper;
import com.springboot.mapper.StudentMapper;
import com.springboot.pojo.Clazz;
import com.springboot.pojo.ClazzQueryDTO;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.StuCountData;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ClazzServiceImpl implements ClazzService {

    @Autowired
    private ClazzMapper clazzMapper;

    @Autowired
    private StudentMapper studentMapper;

    @Override
    public PageResult<Clazz> page(ClazzQueryDTO query) {
        PageHelper.startPage(query.getPage(),query.getPageSize());
        List<Clazz> clazzList = clazzMapper.page(query);
        Page<Clazz> p = (Page<Clazz>)clazzList;
        return new PageResult<Clazz>(p.getTotal(),p.getResult());
        //PageHelper.startPage(...) 设置分页，clazzMapper.list(query) 查询后返回 PageHelper 的分页结果；转成 Page<Clazz> 后：
        //•
        //p.getTotal()：符合条件的总记录数（不只当前页）。
        //•
        //p.getResult()：当前页实际查到的班级数据。
        //最后 new PageResult<>(p.getTotal(), p.getResult()) 把总数和当前页数据一起返回。
    }
    @Transactional(rollbackFor = {Exception.class})
    @Override
    public void delete(List<Integer> ids) {
        studentMapper.setClassIdToZeroByClassIds(ids);
        clazzMapper.delete(ids);
    }
    @Transactional(rollbackFor = {Exception.class})
    @Override
    public void insert(Clazz clazz) {
        clazz.setCreateDate(LocalDateTime.now());
        clazz.setUpdateDate(LocalDateTime.now());
        clazzMapper.insert(clazz);

    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public Clazz selectById(Integer id) {
        return clazzMapper.selectById(id);
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public void updateById(Clazz clazz) {
        clazz.setUpdateDate(LocalDateTime.now());
        clazzMapper.updateById(clazz);
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public List<Clazz> list() {
        return clazzMapper.list();
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public List<StuCountData> count() {
        return clazzMapper.stuCountData();
    }
}
