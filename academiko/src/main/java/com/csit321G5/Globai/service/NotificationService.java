package com.csit321G5.Globai.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.entity.NotificationEntity;
import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.repository.NotificationRepository;

@Service
public class NotificationService {

    @Autowired
    NotificationRepository nrepo;

    public void send(UserEntity user, CourseEntity course, String message) {
        NotificationEntity notification = new NotificationEntity();
        notification.setUser(user);
        notification.setCourse(course);
        notification.setMessage(message);
        notification.setCreatedat(LocalDateTime.now());
        notification.setSeen(false);
        nrepo.save(notification);
    }

    public List<NotificationEntity> getNotifications(int userid, String code) {
        return nrepo.findByUser_UseridAndCourse_CoursecodeOrderByCreatedatDescNotificationidDesc(userid, code);
    }

    @Transactional
    public List<NotificationEntity> markAllSeen(int userid, String code) {
        List<NotificationEntity> list = getNotifications(userid, code);
        list.forEach(notification -> notification.setSeen(true));
        return nrepo.saveAll(list);
    }
}