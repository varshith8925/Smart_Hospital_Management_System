package com.hospital.backend.dto.response;

import java.util.List;

public record DashboardContractResponse(
        long totalDoctors,
        long totalPatients,
        long totalAppointments,
        long pendingLeaveRequests,
        Double totalRevenue,
        List<DepartmentVisitResponse> visitsByDepartment,
        List<DoctorVisitResponse> visitsByDoctor
) {
    public record DepartmentVisitResponse(String departmentName, long visitCount) {}
    public record DoctorVisitResponse(String doctorName, long visitCount) {}
}
