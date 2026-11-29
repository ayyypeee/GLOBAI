package com.csit321G5.Globai.service;

import java.text.DecimalFormat;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.dto.GradeRequest;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.entity.GradeEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.EnrollmentRepository;
import com.csit321G5.Globai.repository.GradeRepository;

@Service
public class GradeService {

    private static final List<String> CATEGORIES = List.of("Quizzes", "Activities", "Midterm", "Finals");

    @Autowired
    GradeRepository grepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    NotificationService nserv;

    @Transactional
    public GradeEntity saveGrade(GradeRequest request) {
        if (!CATEGORIES.contains(request.category())) {
            throw ApiError.badRequest("Choose a valid grade item.");
        }
        if (request.score() != null && (request.score() < 0 || request.score() > 100)) {
            throw ApiError.badRequest("Grades must be from 0 to 100.");
        }
        EnrollmentEntity enrollment = erepo.findById(request.enrollmentid())
                .orElseThrow(() -> ApiError.badRequest("Choose a valid student."));
        GradeEntity grade = grepo
                .findByEnrollment_EnrollmentidAndCategory(enrollment.getEnrollmentid(), request.category())
                .orElseGet(GradeEntity::new);
        boolean changed = request.score() != null && !request.score().equals(grade.getScore());
        grade.setEnrollment(enrollment);
        grade.setCategory(request.category());
        grade.setScore(request.score());
        GradeEntity saved = grepo.save(grade);
        if (changed) {
            nserv.send(enrollment.getStudent().getUser(), enrollment.getCourse(),
                    "Your " + request.category() + " grade in " + enrollment.getCourse().getTitle() + " is now "
                            + new DecimalFormat("0.##").format(request.score()) + ".");
        }
        return saved;
    }

    public List<GradeEntity> getGradesByCourse(String code) {
        return grepo.findByEnrollment_Course_Coursecode(code);
    }

    public List<GradeEntity> getGradesByStudent(int userid, String code) {
        erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));
        return grepo.findByEnrollment_Student_User_UseridAndEnrollment_Course_Coursecode(userid, code);
    }
}