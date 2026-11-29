package com.csit321G5.Globai.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.QuizResultEntity;

@Repository
public interface QuizResultRepository extends JpaRepository<QuizResultEntity, Integer> {

    Optional<QuizResultEntity> findByQuiz_QuizidAndEnrollment_Enrollmentid(int quizid, int enrollmentid);

    List<QuizResultEntity> findByQuiz_Quizid(int quizid);

    List<QuizResultEntity> findByQuiz_Course_Coursecode(String coursecode);

    List<QuizResultEntity> findByEnrollment_Student_User_UseridAndQuiz_Course_Coursecode(int userid, String coursecode);
}