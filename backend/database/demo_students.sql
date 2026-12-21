INSERT INTO students (student_number, first_name, last_name, date_of_birth, gender, section_id)
SELECT
  'STU-' || LPAD(nextval('student_number_seq')::text, 4, '0'),
  (ARRAY['Ali','Omar','Sara','Mariam','Yusuf','Layla','Khalid','Noor','Hamza','Aisha'])[1 + (g % 10)],
  (ARRAY['Hassan','Ahmed','Ibrahim','Salem','Mahmoud'])[1 + (g % 5)],
  DATE '2015-01-01' + (g * 37),
  CASE WHEN g % 2 = 0 THEN 'male' ELSE 'female' END,
  (SELECT s.id
     FROM sections s
     JOIN classes c ON c.id = s.class_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
    WHERE ay.is_current AND c.name = 'Grade ' || (1 + g % 6) AND s.name = 'A')
FROM generate_series(1, 25) AS g;