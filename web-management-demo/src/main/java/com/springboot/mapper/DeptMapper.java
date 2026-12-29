package com.springboot.mapper;

import com.springboot.pojo.Dept;
import org.apache.ibatis.annotations.*;

import java.util.List;

@Mapper//自动创建实现类对象并且放入IOC容器，在别的地方使用要创建接口对象
public interface DeptMapper {
    @Select("select * from dept order by update_date desc")
    List<Dept> findAll();

    @Delete("delete from dept where id = #{id}")
    void deleteById(Integer id);

    @Insert("insert into dept (name,create_date,update_date) values (#{name},#{createDate},#{updateDate})")
    void insert(Dept dept);

    @Update("update dept set name = #{name},update_date = #{updateDate} where id = #{id}")
    void update(Dept dept);

    @Select("select * from dept where id = #{id}")
    Dept selectListById(Dept dept);
}
