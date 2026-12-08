package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.entity.NotificationEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.NotificationService;

@RestController
@RequestMapping("/notification/api")
public class NotificationController {

    @Autowired
    Access access;

    @Autowired
    NotificationService nserv;

    @GetMapping("/getNotifications/{userid}/{code}")
    public List<NotificationEntity> getNotifications(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return nserv.getNotifications(userid, code);
    }

    @PutMapping("/markAllSeen/{userid}/{code}")
    public List<NotificationEntity> markAllSeen(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return nserv.markAllSeen(userid, code);
    }
}