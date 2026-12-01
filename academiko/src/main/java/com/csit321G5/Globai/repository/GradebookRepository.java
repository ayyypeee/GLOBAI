package com.csit321G5.Globai.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.GradebookEntity;

@Repository
public interface GradebookRepository extends JpaRepository<GradebookEntity, Integer> {

    Optional<GradebookEntity> findByCourse_Coursecode(String coursecode);
}