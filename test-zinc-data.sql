-- Sample data for testing Django models through Zinc integration
-- Run this SQL to insert test data into your Django model tables

-- HospitalInfo model data (hms_hospital_info)
INSERT INTO hms_hospital_info (firm_name, address1, synced_at) VALUES
('City Medical Center', '123 Main Street, Downtown', NOW()),
('General Hospital', '456 Oak Avenue, Suburban', NOW()),
('Specialty Care Clinic', '789 Pine Road, Medical District', NOW());

-- Department model data (hms_department)  
INSERT INTO hms_department (code, name, synced_at) VALUES
('CARD', 'Cardiology', NOW()),
('ORTH', 'Orthopedics', NOW()),
('NEUR', 'Neurology', NOW()),
('DERM', 'Dermatology', NOW()),
('PEDI', 'Pediatrics', NOW());

-- Doctor model data (hms_doctors)
INSERT INTO hms_doctors (code, name, rate, department, avg_con_time, qualification, synced_at) VALUES
('D001', 'Dr. John Smith', 500.00, 'CARD', 30, 'MD Cardiology', NOW()),
('D002', 'Dr. Sarah Johnson', 450.00, 'ORTH', 25, 'MS Orthopedic Surgery', NOW()),
('D003', 'Dr. Michael Brown', 600.00, 'NEUR', 45, 'MD PhD Neurology', NOW()),
('D004', 'Dr. Emily Davis', 400.00, 'DERM', 20, 'MD Dermatology', NOW()),
('D005', 'Dr. Robert Wilson', 350.00, 'PEDI', 15, 'MD Pediatrics', NOW());

-- DoctorTiming model data (hms_doctorstiming)
INSERT INTO hms_doctorstiming (slno, code, t1, t2, synced_at) VALUES
(1, 'D001', 9.0, 17.0, NOW()),  -- Dr. Smith: 9 AM to 5 PM
(2, 'D002', 8.0, 16.0, NOW()),  -- Dr. Johnson: 8 AM to 4 PM  
(3, 'D003', 10.0, 18.0, NOW()), -- Dr. Brown: 10 AM to 6 PM
(4, 'D004', 9.0, 15.0, NOW()),  -- Dr. Davis: 9 AM to 3 PM
(5, 'D005', 8.0, 14.0, NOW());  -- Dr. Wilson: 8 AM to 2 PM

-- Verify data insertion
SELECT 'HospitalInfo' as table_name, COUNT(*) as record_count FROM hms_hospital_info
UNION ALL
SELECT 'Doctor' as table_name, COUNT(*) as record_count FROM hms_doctors  
UNION ALL
SELECT 'Department' as table_name, COUNT(*) as record_count FROM hms_department
UNION ALL
SELECT 'DoctorTiming' as table_name, COUNT(*) as record_count FROM hms_doctorstiming;