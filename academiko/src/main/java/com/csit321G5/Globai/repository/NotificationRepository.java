package com.csit321G5.Globai.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.csit321G5.Globai.entity.NotificationEntity;

@Repository
public interface NotificationRepository extends JpaRepository<NotificationEntity, Integer> {

    List<NotificationEntity> findByUser_UseridAndCourse_CoursecodeOrderByCreatedatDescNotificationidDesc(int userid, String coursecode);
}