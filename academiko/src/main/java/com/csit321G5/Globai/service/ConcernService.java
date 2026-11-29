package com.csit321G5.Globai.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.dto.ConcernReply;
import com.csit321G5.Globai.dto.ConcernRequest;
import com.csit321G5.Globai.entity.ConcernEntity;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.ConcernRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;

@Service
public class ConcernService {

    private static final int MAX_LENGTH = 1000;

    @Autowired
    ConcernRepository crepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    NotificationService nserv;

    @Transactional
    public ConcernEntity postConcern(int userid, String code, ConcernRequest request) {
        EnrollmentEntity enrollment = findEnrollment(userid, code);
        String gradeitem = clean(request.gradeitem());
        String message = clean(request.message());
        if (gradeitem.isEmpty() || message.isEmpty() || message.length() > MAX_LENGTH) {
            throw ApiError.badRequest("Choose a grade item and write your concern (up to 1000 characters).");
        }
        ConcernEntity concern = new ConcernEntity();
        concern.setEnrollment(enrollment);
        concern.setGradeitem(gradeitem);
        concern.setMessage(message);
        concern.setStatus("OPEN");
        concern.setDatecreated(LocalDateTime.now());
        return crepo.save(concern);
    }

    public List<ConcernEntity> getConcernsByCourse(String code) {
        return crepo.findByEnrollment_Course_CoursecodeOrderByDatecreatedDesc(code);
    }

    public List<ConcernEntity> getConcernsByStudent(int userid, String code) {
        findEnrollment(userid, code);
        return crepo.findByEnrollment_Student_User_UseridAndEnrollment_Course_CoursecodeOrderByDatecreatedDesc(userid, code);
    }

    @Transactional
    public ConcernEntity replyConcern(int id, ConcernReply details) {
        ConcernEntity concern = crepo.findById(id)
                .orElseThrow(() -> ApiError.notFound("Concern " + id + " does not exist!"));
        String reply = clean(details.reply());
        String status = clean(details.status()).toUpperCase();
        if (reply.isEmpty() || reply.length() > MAX_LENGTH) {
            throw ApiError.badRequest("Write a reply (up to 1000 characters).");
        }
        if (!"OPEN".equals(status) && !"RESOLVED".equals(status)) {
            throw ApiError.badRequest("Status must be OPEN or RESOLVED.");
        }
        concern.setReply(reply);
        concern.setStatus(status);
        ConcernEntity saved = crepo.save(concern);
        EnrollmentEntity enrollment = saved.getEnrollment();
        nserv.send(enrollment.getStudent().getUser(), enrollment.getCourse(),
                "Your teacher " + ("RESOLVED".equals(status) ? "resolved" : "replied to") + " your concern about "
                        + saved.getGradeitem() + " in " + enrollment.getCourse().getTitle() + ".");
        return saved;
    }

    private EnrollmentEntity findEnrollment(int userid, String code) {
        return erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }
}