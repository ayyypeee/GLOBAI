package com.csit321G5.Globai.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.GradeEntity;

@Repository
public interface GradeRepository extends JpaRepository<GradeEntity, Integer> {

    Optional<GradeEntity> findByEnrollment_EnrollmentidAndCategory(int enrollmentid, String category);

    List<GradeEntity> findByEnrollment_Course_Coursecode(String coursecode);

    List<GradeEntity> findByEnrollment_Student_User_UseridAndEnrollment_Course_Coursecode(int userid, String coursecode);
}