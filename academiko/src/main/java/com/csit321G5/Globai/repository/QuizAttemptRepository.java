package com.csit321G5.Globai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.QuizAttemptEntity;

@Repository
public interface QuizAttemptRepository extends JpaRepository<QuizAttemptEntity, String> {

    List<QuizAttemptEntity> findByCourse_Coursecode(String coursecode);

    List<QuizAttemptEntity> findByCourse_CoursecodeAndStudentid(String coursecode, String studentid);
}
//new