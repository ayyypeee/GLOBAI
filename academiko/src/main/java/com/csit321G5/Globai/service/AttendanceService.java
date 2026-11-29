package com.csit321G5.Globai.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.dto.AttendanceRequest;
import com.csit321G5.Globai.entity.AttendanceEntity;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.AttendanceRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;

@Service
public class AttendanceService {

    private static final List<String> STATUSES = List.of("PRESENT", "LATE", "ABSENT");

    @Autowired
    AttendanceRepository arepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    NotificationService nserv;

    @Transactional
    public List<AttendanceEntity> saveSession(AttendanceRequest request) {
        if (request.sessiondate() == null || request.marks() == null || request.marks().isEmpty()) {
            throw ApiError.badRequest("Choose a date and mark at least one student.");
        }
        List<AttendanceEntity> saved = new ArrayList<>();
        for (AttendanceRequest.Mark mark : request.marks()) {
            String status = mark.status() == null ? "" : mark.status().trim().toUpperCase();
            if (!STATUSES.contains(status)) {
                throw ApiError.badRequest("Status must be PRESENT, LATE or ABSENT.");
            }
            EnrollmentEntity enrollment = erepo.findById(mark.enrollmentid())
                    .orElseThrow(() -> ApiError.badRequest("Choose a valid student."));
            if (!enrollment.getCourse().getCoursecode().equals(request.coursecode())) {
                throw ApiError.badRequest("That student is not in this class.");
            }
            AttendanceEntity record = arepo
                    .findByEnrollment_EnrollmentidAndSessiondate(enrollment.getEnrollmentid(), request.sessiondate())
                    .orElseGet(AttendanceEntity::new);
            boolean changed = !status.equals(record.getStatus());
            record.setEnrollment(enrollment);
            record.setSessiondate(request.sessiondate());
            record.setStatus(status);
            saved.add(arepo.save(record));
            if (changed) {
                nserv.send(enrollment.getStudent().getUser(), enrollment.getCourse(),
                        "Attendance for " + request.sessiondate() + " in " + enrollment.getCourse().getTitle() + ": "
                                + status.charAt(0) + status.substring(1).toLowerCase());
            }
        }
        return saved;
    }

    public List<AttendanceEntity> getAttendanceByCourse(String code) {
        return arepo.findByEnrollment_Course_Coursecode(code);
    }

    public List<AttendanceEntity> getAttendanceByStudent(int userid, String code) {
        erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));
        return arepo.findByEnrollment_Student_User_UseridAndEnrollment_Course_Coursecode(userid, code);
    }
}