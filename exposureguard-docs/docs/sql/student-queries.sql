SELECT 
 s.id as sourcs_id ,
 COUNT(f.id) as finding_count, 
 s.name as Name 
FROM sources s 
LEFT JOIN findings f ON s.id=f.source_id GROUP BY s.id, s.name,s.type;

--Listinge the sources and total findings of each sources using the Left join
-- because the left join shows the all sources for the table with the total number of findings during scanner.