package com.springboot.mapper;


import com.springboot.pojo.Staff;
import com.springboot.pojo.StaffQueryDTO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

@Mapper
public interface StaffMapper {

    //----------------原始分页查询
    /*@Select("select count(*) from staff s left join dept d on s.dept_id = d.id")
    public long count();

    @Select("select s.*,d.name deptName from staff s left join dept d on s.dept_id = d.id order by s.update_date desc limit #{start},#{pageSize}")
    public List<Staff> list(Integer start,Integer pageSize);*/

   /* //页面查询
    @Select("select s.*,d.name deptName from staff s left join dept d on s.dept_id = d.id order by s.update_date desc")
    public List<Staff> list();
    */

    //页面查询+条件查询

    public List<Staff> page(StaffQueryDTO query);

    @Options(useGeneratedKeys = true,keyProperty = "id")//主键返回
    void insert(Staff staff);

    void deleteByIds(List<Integer> ids);

    Staff listById(Integer id);

    void updateById(Staff staff);

    List<Staff> list();

    List<Map<String, Object>> countStaWorkData();


    Staff selectByUserNameAndPassword(@Param("username") String username,
                                      @Param("password") String password);
}
