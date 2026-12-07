package com.csit321G5.Globai.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.QuizBankEntity;

@Repository
public interface QuizBankRepository extends JpaRepository<QuizBankEntity, Integer> {

    Optional<QuizBankEntity> findByCourse_Coursecode(String coursecode);
}

//new