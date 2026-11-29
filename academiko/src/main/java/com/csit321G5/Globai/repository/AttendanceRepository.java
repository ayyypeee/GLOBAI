package com.csit321G5.Globai.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.AttendanceEntity;

@Repository
public interface AttendanceRepository extends JpaRepository<AttendanceEntity, Integer> {

    Optional<AttendanceEntity> findByEnrollment_EnrollmentidAndSessiondate(int enrollmentid, LocalDate sessiondate);

    List<AttendanceEntity> findByEnrollment_Course_Coursecode(String coursecode);

    List<AttendanceEntity> findByEnrollment_Student_User_UseridAndEnrollment_Course_Coursecode(int userid, String coursecode);
}