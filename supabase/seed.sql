-- ============================================================================
-- Forgeline Academy — static seed data (SQL editor path)
-- Requires auth users + profiles to exist first (run scripts/seed.ts, or
-- create users in Supabase Auth then run this). Profile ids are looked up
-- by email so this file is portable.
-- ============================================================================

do $$
declare
  v_admin uuid; v_i1 uuid; v_i2 uuid;
  v_s1 uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid;
  v_c_mrn uuid; v_c_uiux uuid; v_c_data uuid; v_c_cyber uuid;
  v_b_mrn uuid := '11111111-1111-4111-8111-111111111111';
  v_b_uiux uuid := '22222222-2222-4222-8222-222222222222';
  v_b_data uuid := '33333333-3333-4333-8333-333333333333';
  v_b_cyber uuid := '44444444-4444-4444-8444-444444444444';
begin
  select id into v_admin from profiles where email = 'admin@forgeline.test';
  select id into v_i1 from profiles where email = 'instructor@forgeline.test';
  select id into v_i2 from profiles where email = 'fatima.nazir@forgeline.test';
  select id into v_s1 from profiles where email = 'student@forgeline.test';
  select id into v_s2 from profiles where email = 'mahnoor.khalid@forgeline.test';
  select id into v_s3 from profiles where email = 'usman.ali@forgeline.test';
  select id into v_s4 from profiles where email = 'hira.shah@forgeline.test';
  if v_admin is null or v_s1 is null then
    raise exception 'Seed users missing — run scripts/seed.ts first';
  end if;

  insert into courses (slug, title, category, tag, description, duration_label,
    modules_count, projects_count, fee_pkr, instalments_count, next_batch_date,
    seats_left, status, instructor_id, created_by, illustration, topics, schedule_summary)
  values
    ('mern-stack','Full Stack (MERN)','Development','Most enrolled',
     'Build production-grade apps with MongoDB, Express, React and Node.js.',
     '24 weeks',0,6,45000,3,'05 Jan 2027',6,'published',v_i1,v_admin,
     'code-blocks','["JavaScript","React","Node.js","MongoDB"]','Mon/Wed/Fri · 7:00 PM'),
    ('ui-ux-design','UI/UX Design','Design','New cohort',
     'Design systems, wireframes and portfolio-ready case studies in Figma.',
     '16 weeks',0,4,38000,2,'12 Jan 2027',9,'published',v_i2,v_admin,
     'pen-tool','["Figma","Design Systems","Prototyping"]','Tue/Thu · 6:00 PM'),
    ('data-analytics','Data Analytics','Data','Evening',
     'SQL, dashboards and Python-driven analysis for business teams.',
     '14 weeks',0,3,35000,2,'19 Jan 2027',11,'published',v_i1,v_admin,
     'chart-cube','["SQL","Python","Dashboards"]','Sat/Sun · 10:00 AM'),
    ('cybersecurity','Cybersecurity Fundamentals','Security','Draft',
     'Network defence, secure coding and SOC workflows.',
     '18 weeks',0,4,52000,4,'02 Feb 2027',20,'draft',v_i2,v_admin,
     'shield','["Networking","Linux","Ethical Hacking"]','Mon/Thu · 8:00 PM')
  on conflict (slug) do nothing;

  select id into v_c_mrn from courses where slug='mern-stack';
  select id into v_c_uiux from courses where slug='ui-ux-design';
  select id into v_c_data from courses where slug='data-analytics';
  select id into v_c_cyber from courses where slug='cybersecurity';

  insert into batches (id, name, course_id, instructor_id, start_date, timing,
    capacity, student_count, attendance_pct, completion_pct, is_active)
  values
    (v_b_mrn,'MERN — Batch 04',v_c_mrn,v_i1,current_date-85,'Mon/Wed/Fri · 7:00 PM',30,4,86,80,true),
    (v_b_uiux,'UI/UX — Batch 03',v_c_uiux,v_i2,current_date-60,'Tue/Thu · 6:00 PM',25,4,82,68,true),
    (v_b_data,'Data — Batch 02',v_c_data,v_i1,current_date-50,'Sat/Sun · 10:00 AM',25,4,80,54,true),
    (v_b_cyber,'Cyber — Batch 01',v_c_cyber,v_i2,current_date-10,'Mon/Thu · 8:00 PM',20,0,0,0,false)
  on conflict (id) do nothing;

  insert into enrollments (student_id, batch_id, course_id, enrolled_at,
    progress_pct, lessons_completed, lessons_total, level, attendance_pct, fee_plan, status)
  values
    (v_s1,v_b_mrn,v_c_mrn,current_date-85,80,24,30,'intermediate',88,'installment','active'),
    (v_s2,v_b_mrn,v_c_mrn,current_date-83,64,19,30,'beginner',84,'installment','active'),
    (v_s3,v_b_data,v_c_data,current_date-50,55,12,22,'beginner',80,'full_paid','active'),
    (v_s4,v_b_uiux,v_c_uiux,current_date-60,70,17,25,'intermediate',86,'pending','active'),
    (v_s2,v_b_uiux,v_c_uiux,current_date-58,40,10,25,'beginner',78,'pending','active')
  on conflict (student_id, course_id) do nothing;

  -- Modules
  insert into modules (id, course_id, title, position) values
    ('b0000000-0000-4000-8000-000000000101',v_c_mrn,'Module 01 · React State & Hooks',1),
    ('b0000000-0000-4000-8000-000000000102',v_c_mrn,'Module 02 · Node.js & Express',2),
    ('b0000000-0000-4000-8000-000000000103',v_c_mrn,'Module 03 · MongoDB & APIs',3),
    ('b0000000-0000-4000-8000-000000000104',v_c_uiux,'Module 01 · Design Foundations',1),
    ('b0000000-0000-4000-8000-000000000105',v_c_uiux,'Module 02 · Figma Systems',2),
    ('b0000000-0000-4000-8000-000000000106',v_c_data,'Module 01 · SQL Window Functions',1),
    ('b0000000-0000-4000-8000-000000000107',v_c_data,'Module 02 · Python for Analysis',2),
    ('b0000000-0000-4000-8000-000000000108',v_c_cyber,'Module 01 · Networking Basics',1)
  on conflict (id) do nothing;

  -- Lessons (unlisted YouTube URLs; draft lesson included to test locks)
  insert into lessons (id, module_id, course_id, lesson_number, title, type,
    duration_seconds, position, video_source, video_url, overview, status)
  values
    ('b0000000-0000-4000-8000-000000000201','b0000000-0000-4000-8000-000000000101',v_c_mrn,24,'Custom Hooks & Form State Patterns','video',2280,1,'url','https://www.youtube.com/watch?v=aqz-KE-bpKQ','Extract repeated validation and fetch state into clean reusable hooks.','published'),
    ('b0000000-0000-4000-8000-000000000202','b0000000-0000-4000-8000-000000000102',v_c_mrn,25,'Express Middleware & Error Boundaries','video',2400,1,'url','https://www.youtube.com/watch?v=aqz-KE-bpKQ','Build robust middleware chains and centralised error handling.','published'),
    ('b0000000-0000-4000-8000-000000000203','b0000000-0000-4000-8000-000000000102',v_c_mrn,26,'Zod Payload Validation','notes',1500,2,'none','','Schema-first request validation with Zod and typed error responses.','published'),
    ('b0000000-0000-4000-8000-000000000204','b0000000-0000-4000-8000-000000000103',v_c_mrn,27,'Mongo Aggregation Pipelines','code',2700,1,'none','','Write aggregation pipelines for cohort and retention reporting.','published'),
    ('b0000000-0000-4000-8000-000000000205','b0000000-0000-4000-8000-000000000103',v_c_mrn,28,'Deployment Checklist (Draft)','notes',900,2,'none','','Production deployment checklist — still in draft.','draft'),
    ('b0000000-0000-4000-8000-000000000206','b0000000-0000-4000-8000-000000000104',v_c_uiux,1,'Design Tokens & Grids','video',2100,1,'url','https://www.youtube.com/watch?v=aqz-KE-bpKQ','Spacing, radii and colour tokens that keep UI consistent.','published'),
    ('b0000000-0000-4000-8000-000000000207','b0000000-0000-4000-8000-000000000105',v_c_uiux,2,'Auto-layout Component Kit','notes',1800,1,'none','','Build responsive component kits in Figma with auto-layout.','published'),
    ('b0000000-0000-4000-8000-000000000208','b0000000-0000-4000-8000-000000000106',v_c_data,1,'Window Functions Deep Dive','video',2500,1,'url','https://www.youtube.com/watch?v=aqz-KE-bpKQ','ROW_NUMBER, LAG and running totals for cohort analysis.','published'),
    ('b0000000-0000-4000-8000-000000000209','b0000000-0000-4000-8000-000000000108',v_c_cyber,1,'OSI Model & Packet Capture','video',2400,1,'none','','Networking fundamentals and reading pcaps.','draft')
  on conflict (id) do nothing;

  insert into lesson_resources (id, lesson_id, label, file_type, size_bytes) values
    ('b0000000-0000-4000-8000-000000000301','b0000000-0000-4000-8000-000000000201','Hook Patterns Cheatsheet','PDF',1468006),
    ('b0000000-0000-4000-8000-000000000302','b0000000-0000-4000-8000-000000000201','Starter Repo & Exercises','ZIP',4404019),
    ('b0000000-0000-4000-8000-000000000303','b0000000-0000-4000-8000-000000000202','Express Error Handling Guide','PDF',980000)
  on conflict (id) do nothing;

  -- Assignments + quiz
  insert into assignments (id, course_id, batch_id, module_id, kind, title, instructions,
    deadline, max_score, pass_score, required_for_certificate, submission_type, created_by)
  values
    ('b0000000-0000-4000-8000-000000000401',v_c_mrn,v_b_mrn,'b0000000-0000-4000-8000-000000000102','assignment','Express Student Attendance API',
     'Build GET/POST endpoints for marking batch attendance with Zod payload validation.',
     now()+interval '3 days',10,5,true,'github',v_i1),
    ('b0000000-0000-4000-8000-000000000402',v_c_mrn,v_b_mrn,'b0000000-0000-4000-8000-000000000101','assignment','React Custom Hooks Dashboard Filter',
     'Implement a debounced search + multi-pill filter hook.',
     now()-interval '3 days',10,5,false,'both',v_i1),
    ('b0000000-0000-4000-8000-000000000403',v_c_uiux,v_b_uiux,'b0000000-0000-4000-8000-000000000105','assignment','Mobile Fee Ledger Component Kit',
     'Deliver auto-layout cards, status pills and empty states in Figma or ZIP.',
     now()+interval '7 days',10,5,true,'file',v_i2),
    ('b0000000-0000-4000-8000-000000000404',v_c_data,v_b_data,'b0000000-0000-4000-8000-000000000106','assignment','SQL Batch Dropout Cohort Query',
     'Write a SQL script reporting weekly attendance retention per cohort.',
     now()+interval '9 days',10,5,false,'github',v_i1),
    ('b0000000-0000-4000-8000-000000000405',v_c_mrn,v_b_mrn,'b0000000-0000-4000-8000-000000000101','quiz','React Hooks Fundamentals Quiz',
     '10-minute quiz on hooks rules and dependencies.',
     now()+interval '5 days',10,6,false,'both',v_i1)
  on conflict (id) do nothing;

  insert into quiz_questions (id, assignment_id, question, options, correct_index, marks, position) values
    ('b0000000-0000-4000-8000-000000000501','b0000000-0000-4000-8000-000000000405','What does useEffect run after?','["Render","Commit","Unmount","State init"]',1,2,1),
    ('b0000000-0000-4000-8000-000000000502','b0000000-0000-4000-8000-000000000405','Which hook manages local component state?','["useEffect","useState","useMemo","useRef"]',1,2,2),
    ('b0000000-0000-4000-8000-000000000503','b0000000-0000-4000-8000-000000000405','What is the correct dependency array for []?','["Run once","Run never","Run always","Invalid"]',0,1,3),
    ('b0000000-0000-4000-8000-000000000504','b0000000-0000-4000-8000-000000000405','useCallback is used to memoize…','["Values","Functions","Components","Context"]',1,2,4),
    ('b0000000-0000-4000-8000-000000000505','b0000000-0000-4000-8000-000000000405','Rules of Hooks require hooks be called…','["Conditionally","At top level only","In loops","In classes"]',1,3,5)
  on conflict (id) do nothing;

  insert into submissions (id, assignment_id, student_id, github_url, file_name, answers,
    score, feedback, status, is_late, submitted_at, graded_by, graded_at) values
    ('b0000000-0000-4000-8000-000000000601','b0000000-0000-4000-8000-000000000402',v_s1,'https://github.com/hamza-rauf/filter-hook',null,null,
     8,'Clean hook design. Add tests for debounce edge cases.','graded',false,now()-interval '5 days',v_i1,now()-interval '4 days'),
    ('b0000000-0000-4000-8000-000000000602','b0000000-0000-4000-8000-000000000404',v_s3,'https://github.com/usman-ali/dropout-query',null,null,
     null,null,'submitted',false,now()-interval '1 day',null,null),
    ('b0000000-0000-4000-8000-000000000603','b0000000-0000-4000-8000-000000000405',v_s1,null,null,'{"qq-1":1,"qq-2":1,"qq-3":0,"qq-4":1,"qq-5":1}'::jsonb,
     10,null,'graded',false,now()-interval '2 days',v_i1,now()-interval '2 days')
  on conflict (id) do nothing;

  insert into payments (student_id, batch_id, instalment_label, amount_pkr, paid_pkr,
    due_pkr, due_date, paid_at, status) values
    (v_s1,v_b_mrn,'Instalment 1 of 3',15000,15000,30000,current_date+20,now()-interval '80 days','installment_plan'),
    (v_s3,v_b_data,'Full payment',35000,35000,0,null,now()-interval '48 days','paid'),
    (v_s4,v_b_uiux,'Pending enrolment fee',38000,0,38000,current_date+12,null,'pending_dues')
  on conflict do nothing;

  -- Attendance: 6 sessions
  insert into attendance (batch_id, student_id, session_date, status, marked_by)
  select v_b_mrn, v_s1, current_date - (30 - s.i*3), s.st::attendance_status, v_i1
  from (values
    ('present',0),('present',1),('present',2),('absent',3),('present',4),('present',5)
  ) s(st, i)
  on conflict (batch_id, student_id, session_date) do nothing;

  insert into announcements (id, batch_id, course_id, author_id, title, body, tag, live_link, created_at) values
    ('b0000000-0000-4000-8000-000000000701',v_b_mrn,null,v_i1,'React hooks Q&A today, 7:00 PM',
     'Join the live Q&A in the batch channel. Bring your custom hook questions.','LIVE CLASS',
     'https://meet.google.com/abc-defg-hij',now()),
    ('b0000000-0000-4000-8000-000000000702',v_b_mrn,null,v_admin,'Express API assignment deadline reminder',
     'Assignment 01 is due in 3 days. Late submissions are accepted but marked.','UPDATE',null,now()-interval '2 days'),
    ('b0000000-0000-4000-8000-000000000703',v_b_uiux,null,v_i2,'Design critique session moved to Lab 2',
     'Thursday''s critique moves to Lab 2 — same time.','UPDATE',null,now()-interval '4 days')
  on conflict (id) do nothing;

  insert into announcement_reads (announcement_id, user_id) values
    ('b0000000-0000-4000-8000-000000000701', v_s1) on conflict do nothing;

  -- Conversations
  insert into conversations (id, kind) values ('b0000000-0000-4000-8000-000000000801','direct') on conflict (id) do nothing;
  insert into conversation_participants (conversation_id, user_id) values
    ('b0000000-0000-4000-8000-000000000801', v_s1), ('b0000000-0000-4000-8000-000000000801', v_i1)
  on conflict do nothing;
  insert into messages (id, conversation_id, sender_id, body, created_at) values
    ('b0000000-0000-4000-8000-000000000901','b0000000-0000-4000-8000-000000000801',v_s1,'Sir, can we get an extension on the attendance API?',now()-interval '1 day'),
    ('b0000000-0000-4000-8000-000000000902','b0000000-0000-4000-8000-000000000801',v_i1,'Yes — deadline moved to Friday. Keep the Zod validation strict.',now()-interval '1 day'+interval '1 hour')
  on conflict (id) do nothing;

  insert into conversations (id, kind, batch_id) values ('b0000000-0000-4000-8000-000000000802','batch',v_b_mrn)
    on conflict (id) do nothing;
  insert into conversation_participants (conversation_id, user_id)
    select 'b0000000-0000-4000-8000-000000000802', uid from (values (v_s1),(v_s2),(v_i1),(v_admin)) t(uid)
  on conflict do nothing;
  insert into messages (id, conversation_id, sender_id, body, created_at) values
    ('b0000000-0000-4000-8000-000000000903','b0000000-0000-4000-8000-000000000802',v_i1,'Reminder: hooks Q&A at 7 PM tonight.',now()),
    ('b0000000-0000-4000-8000-000000000904','b0000000-0000-4000-8000-000000000802',v_s2,'Will join — sending my useDebounce hook for review.',now()+interval '30 minutes')
  on conflict (id) do nothing;

  insert into schedule_events (id, batch_id, course_title, title, day_index, date_num,
    start_hour, duration_hours, kind, join_url, instructor_name, room_label) values
    ('b0000000-0000-4000-8000-000000000a01',v_b_mrn,'Full Stack (MERN)','Live class — React hooks',5,12,19,1,'live',
     'https://meet.google.com/abc-defg-hij','Ayesha Tariq','Portal Stream'),
    ('b0000000-0000-4000-8000-000000000a02',v_b_mrn,'Full Stack (MERN)','Assignment 01 due',6,14,14,1,'deadline',
     null,'Ayesha Tariq','—'),
    ('b0000000-0000-4000-8000-000000000a03',v_b_data,'Data Analytics','SQL lab — window functions',0,13,10,2,'lab',
     null,'Ayesha Tariq','Lab 1')
  on conflict (id) do nothing;

  insert into certificates (id, certificate_id, student_id, course_id, batch_id, grade, status, issued_at) values
    ('b0000000-0000-4000-8000-000000000b01','FGL-2026-0418',v_s1,v_c_mrn,v_b_mrn,'Distinction','issued',current_date-10)
  on conflict (id) do nothing;
end $$;
