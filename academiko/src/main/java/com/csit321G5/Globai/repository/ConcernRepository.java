package com.csit321G5.Globai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.ConcernEntity;

@Repository
public interface ConcernRepository extends JpaRepository<ConcernEntity, Integer> {

    List<ConcernEntity> findByEnrollment_Course_CoursecodeOrderByDatecreatedDesc(String coursecode);

    List<ConcernEntity> findByEnrollment_Student_User_UseridAndEnrollment_Course_CoursecodeOrderByDatecreatedDesc(int userid, String coursecode);
}