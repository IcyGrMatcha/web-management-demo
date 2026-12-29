package com.springboot.Service;

import com.springboot.pojo.Clazz;
import com.springboot.pojo.ClazzQueryDTO;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.StuCountData;

import java.util.List;

public interface ClazzService {
    PageResult<Clazz> page(ClazzQueryDTO query);

    void delete(List<Integer> ids);

    void insert(Clazz clazz);

    Clazz selectById(Integer id);

    void updateById(Clazz clazz);

    List<Clazz> list();

    List<StuCountData> count();
}
