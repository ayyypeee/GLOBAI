package com.csit321G5.Globai.service;

import java.text.DecimalFormat;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.dto.QuizRequest;
import com.csit321G5.Globai.dto.QuizResultRequest;
import com.csit321G5.Globai.dto.QuizView;
import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.entity.QuizEntity;
import com.csit321G5.Globai.entity.QuizResultEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.CourseRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;
import com.csit321G5.Globai.repository.QuizRepository;
import com.csit321G5.Globai.repository.QuizResultRepository;

@Service
public class QuizService {

    @Autowired
    QuizRepository qrepo;

    @Autowired
    QuizResultRepository rrepo;

    @Autowired
    CourseRepository crepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    NotificationService nserv;

    @Transactional
    public QuizEntity postQuiz(QuizRequest request) {
        checkDetails(request);
        CourseEntity course = crepo.findById(request.coursecode() == null ? "" : request.coursecode())
                .orElseThrow(() -> ApiError.badRequest("Choose a valid course."));
        QuizEntity quiz = new QuizEntity();
        quiz.setCourse(course);
        fill(quiz, request);
        QuizEntity saved = qrepo.save(quiz);
        erepo.findByCourse_Coursecode(course.getCoursecode()).forEach(enrollment -> nserv.send(
                enrollment.getStudent().getUser(), course,
                "New quiz in " + course.getTitle() + ": " + saved.getTitle() + ", due " + saved.getDuedate() + "."));
        return saved;
    }

    public List<QuizEntity> getQuizzesByCourse(String code) {
        return qrepo.findByCourse_CoursecodeOrderByDuedateAsc(code);
    }

    @Transactional
    public QuizEntity putQuiz(int id, QuizRequest request) {
        QuizEntity quiz = find(id);
        checkDetails(request);
        boolean tooLow = rrepo.findByQuiz_Quizid(id).stream()
                .anyMatch(result -> result.getScore() != null && result.getScore() > request.totalpoints());
        if (tooLow) {
            throw ApiError.badRequest("A recorded score is higher than the new total points.");
        }
        fill(quiz, request);
        return qrepo.save(quiz);
    }

    @Transactional
    public String deleteQuiz(int id) {
        find(id);
        qrepo.deleteById(id);
        return "Quiz " + id + " is successfully deleted!";
    }

    public List<QuizResultEntity> getResultsByCourse(String code) {
        return rrepo.findByQuiz_Course_Coursecode(code);
    }

    @Transactional
    public QuizResultEntity saveResult(QuizResultRequest request) {
        QuizEntity quiz = find(request.quizid());
        EnrollmentEntity enrollment = erepo.findById(request.enrollmentid())
                .orElseThrow(() -> ApiError.badRequest("Choose a valid student."));
        if (!enrollment.getCourse().getCoursecode().equals(quiz.getCourse().getCoursecode())) {
            throw ApiError.badRequest("That student is not in this class.");
        }
        if (request.score() != null && (request.score() < 0 || request.score() > quiz.getTotalpoints())) {
            throw ApiError.badRequest("Score must be from 0 to " + quiz.getTotalpoints() + ".");
        }
        QuizResultEntity result = rrepo
                .findByQuiz_QuizidAndEnrollment_Enrollmentid(quiz.getQuizid(), enrollment.getEnrollmentid())
                .orElseGet(QuizResultEntity::new);
        boolean changed = request.score() != null && !request.score().equals(result.getScore());
        result.setQuiz(quiz);
        result.setEnrollment(enrollment);
        result.setScore(request.score());
        QuizResultEntity saved = rrepo.save(result);
        if (changed) {
            nserv.send(enrollment.getStudent().getUser(), enrollment.getCourse(),
                    "Your score for " + quiz.getTitle() + " is " + new DecimalFormat("0.##").format(request.score())
                            + "/" + quiz.getTotalpoints() + ".");
        }
        return saved;
    }

    public List<QuizView> getQuizzesByStudent(int userid, String code) {
        erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));
        Map<Integer, Double> scores = new HashMap<>();
        rrepo.findByEnrollment_Student_User_UseridAndQuiz_Course_Coursecode(userid, code)
                .forEach(result -> scores.put(result.getQuiz().getQuizid(), result.getScore()));
        return qrepo.findByCourse_CoursecodeOrderByDuedateAsc(code).stream()
                .map(quiz -> new QuizView(quiz.getQuizid(), quiz.getTitle(), quiz.getDuedate(),
                        quiz.getTotalpoints(), scores.get(quiz.getQuizid())))
                .toList();
    }

    private QuizEntity find(int id) {
        return qrepo.findById(id).orElseThrow(() -> ApiError.notFound("Quiz " + id + " does not exist!"));
    }

    private void fill(QuizEntity quiz, QuizRequest request) {
        quiz.setTitle(request.title().trim());
        quiz.setDuedate(request.duedate());
        quiz.setTotalpoints(request.totalpoints());
    }

    private void checkDetails(QuizRequest request) {
        if (request.title() == null || request.title().isBlank() || request.duedate() == null
                || request.totalpoints() < 1 || request.totalpoints() > 1000) {
            throw ApiError.badRequest("Enter a title, a due date and total points from 1 to 1000.");
        }
    }
}