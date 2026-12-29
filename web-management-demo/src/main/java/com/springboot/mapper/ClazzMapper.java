package com.springboot.mapper;

import com.springboot.pojo.Clazz;
import com.springboot.pojo.ClazzQueryDTO;
import com.springboot.pojo.StuCountData;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ClazzMapper {

    List<Clazz> page(ClazzQueryDTO query);


    void delete(@Param("ids") List<Integer> ids);

    @Options(useGeneratedKeys = true,keyProperty = "id")
    void insert(Clazz clazz);

    Clazz selectById(Integer id);

    void updateById(Clazz clazz);

    List<Clazz> list();

    //List<Map<String,Object>> countStuData();ap 不限于两个元素，可以放任意多个“键-值”对。比如一行查询结果有班级 ID、班级名称和学生人数，Map 就可以存这三个值。
    //如果查询结果的字段是固定的，更推荐定义一个专门的 DTO/POJO，类型明确
    List<StuCountData> stuCountData();
}
