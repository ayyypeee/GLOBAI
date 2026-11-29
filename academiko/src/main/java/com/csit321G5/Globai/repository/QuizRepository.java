package com.csit321G5.Globai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.QuizEntity;

@Repository
public interface QuizRepository extends JpaRepository<QuizEntity, Integer> {

    List<QuizEntity> findByCourse_CoursecodeOrderByDuedateAsc(String coursecode);
}