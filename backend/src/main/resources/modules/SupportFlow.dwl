%dw 2.0
import * from dw::core::Arrays
import hours, days from dw::core::Periods
import try from dw::Runtime
var rules = [
 {category:"Security",department:"Security Team",keywords:["hacked","hacking","fraud","fraudulent","unauthorized","unauthorised","security breach","data breach","stolen account","suspicious activity"]},
 {category:"Billing",department:"Billing Team",keywords:["payment","refund","charged","billing","invoice","subscription","transaction","overcharged","duplicate charge","deducted"]},
 {category:"Account",department:"Account Support",keywords:["login","log in","sign in","password","account","registration","verification","locked out","profile","otp"]},
 {category:"Delivery",department:"Logistics Team",keywords:["delivery","delivered","order","shipment","tracking","courier","package","parcel","not arrived"]},
 {category:"Technical",department:"Technical Support",keywords:["error","crash","crashing","bug","website","application","app","server","technical","not working","loading","slow","broken"]}
]
var criticalWords = ["hacked","fraud","fraudulent","security breach","data breach","unauthorized transaction","unauthorised transaction","system outage","server down","stolen account"]
var highWords = ["urgent","urgently","immediately","as soon as possible","cannot","unable","charged twice","not working","crash","crashing","blocked","locked out","failed"]
var targets = {Critical:2,High:8,Medium:24,Low:48}
var priorities = ["Critical","High","Medium","Low"]
var departments = ["Billing Team","Technical Support","Account Support","Logistics Team","Security Team","Customer Support"]
var transitions = {Open:["In Progress","Escalated"],"In Progress":["Escalated","Resolved"],Escalated:["In Progress","Resolved"],Resolved:["In Progress","Closed"],Closed:[]}
fun normalize(s) = trim(lower((s replace /[^\p{L}\p{N}\s]/ with " ") replace /\s+/ with " "))
fun hasWord(s,k) = (" " ++ s ++ " ") contains (" " ++ k ++ " ")
fun hasAny(s,ks) = sizeOf(ks filter ((k) -> hasWord(s,k))) > 0
fun score(s,ks) = sum((ks filter ((k) -> hasWord(s,k))) map ((k) -> sizeOf(k splitBy " ")))
fun validComplaint(s) = do {
 var words = (trim(s) scan /\p{L}+/) map ((x) -> lower(x[0]))
 ---
 sizeOf(trim(s)) >= 15 and sizeOf(s) <= 1000 and sizeOf(words) >= 3 and sizeOf(words distinctBy $) >= 2
}
fun classify(s) = do {
 var text = normalize(s)
 var scores = (rules filter ((r) -> r.category != "Security")) map ((r) -> {category:r.category,department:r.department,score:score(text,r.keywords)})
 var best = max(scores map $.score)
 var matchRule = if (hasAny(text,rules[0].keywords)) rules[0] else if (best > 0) (scores filter ($.score == best))[0] else {category:"General Inquiry",department:"Customer Support"}
 var priority = if (matchRule.category == "Security" or hasAny(text,criticalWords)) "Critical" else if (hasAny(text,highWords)) "High" else if (matchRule.category == "General Inquiry") "Low" else "Medium"
 ---
 {category:matchRule.category,department:matchRule.department,priority:priority,resolutionHours:targets[(priority)],escalationRequired:priority == "Critical" or priority == "High"}
}
fun ts(t) = (t >> "UTC") as String {format:"uuuu-MM-dd'T'HH:mm:ss.SSSXXX"}
fun sfDate(s) = do {
 var parsed = try(() -> s as DateTime)
 ---
 if (parsed.success) parsed.result else s as DateTime {format:"uuuu-MM-dd'T'HH:mm:ss.SSSZ"}
}
fun newId() = "SF-" ++ upper(((uuid() replace /-/ with "")[0 to 15]))
fun put(o,k,v) = (o - k) ++ {(k):v}
fun saveEntry(state,e) = {entries:(state.entries filter ((x) -> x.id != e.id)) ++ [e]}
fun event(id,stage,message,t) = {id:uuid(),ticketId:id,stage:stage,state:"completed",level:"success",message:message,timestamp:t,mode:"live"}
// Phase 13: keep CRM routing and priority safeguards on the Mule server.
fun phase13Choose(s,candidate) = do {
 var base = classify(s)
 var catMap = {Security:"Security Team",Billing:"Billing Team",Account:"Account Support",Delivery:"Logistics Team",Technical:"Technical Support","General Inquiry":"Customer Support"}
 ---
 if (not (candidate is Object)) {analysis:base,mode:"rule-based"}
 else if (candidate.classificationMode != "ml" or not ((keysOf(catMap) map ($ as String)) contains (candidate.category default "")) or not (priorities contains (candidate.priority default ""))) {analysis:base,mode:"rule-based"}
 else if (base.category != "General Inquiry" and candidate.category != base.category) {analysis:base,mode:"rule-based"}
 else do {
   var cat = candidate.category
   var p = if (cat == "Security") "Critical" else if (targets[(candidate.priority)] < base.resolutionHours) candidate.priority else if (cat != "General Inquiry" and base.priority == "Low") "Medium" else base.priority
   ---
   {analysis:{category:cat,department:catMap[(cat)],priority:p,resolutionHours:targets[(p)],escalationRequired:p == "Critical" or p == "High"},mode:"ml"}
 }
}
fun reservation(req,role,key,chosen) = do {
 var a = chosen.analysis
 var t = (now() as String {format:"uuuu-MM-dd'T'HH:mm:ssXXX"}) as DateTime
 var id = newId()
 ---
 {id:id,role:role,key:key,request:req,analysis:a,classificationMode:chosen.mode,processedAt:ts(t),dueAt:ts(t + hours(a.resolutionHours)),response:null,history:[],messages:[],messageKeys:[],events:[event(id,"mulesoft","Validated registration request.",ts(t)),event(id,"classification",if (chosen.mode == "ml") "ML-assisted classification completed." else "Rule-based classification completed.",ts(t))]}
}
fun casePayload(e) = {Subject:"SupportFlow - " ++ e.analysis.category,Description:e.request.complaint,Status:"Open",Priority:e.analysis.priority,Origin:"Web",SupportFlow_Ticket_ID__c:e.id,Complaint_Category__c:e.analysis.category,Support_Department__c:e.analysis.department,Resolution_Hours__c:e.analysis.resolutionHours,Resolution_Due_At__c:e.dueAt,Escalation_Required__c:e.analysis.escalationRequired}
var selectFields = "Id,CaseNumber,Description,Status,Priority,Origin,OwnerId,CreatedDate,LastModifiedDate,SupportFlow_Ticket_ID__c,Complaint_Category__c,Support_Department__c,Resolution_Hours__c,Resolution_Due_At__c,Escalation_Required__c"
fun caseQuery(id) = "SELECT " ++ selectFields ++ " FROM Case WHERE SupportFlow_Ticket_ID__c = '" ++ id ++ "'"
fun queueQuery(dept) = "SELECT Id FROM Group WHERE Type = 'Queue' AND DeveloperName = '" ++ (dept replace / / with "_") ++ "'"
fun matchesReservation(c,e) = c.SupportFlow_Ticket_ID__c == e.id and c.Description == e.request.complaint and c.Complaint_Category__c == e.analysis.category and c.Priority == e.analysis.priority and c.Support_Department__c == e.analysis.department and c.Resolution_Hours__c == e.analysis.resolutionHours and c.Status == "Open" and c.Origin == "Web" and c.Escalation_Required__c == e.analysis.escalationRequired and ts(sfDate(c.Resolution_Due_At__c)) == e.dueAt
fun ticket(c,e) = {id:c.SupportFlow_Ticket_ID__c,complaint:c.Description,category:c.Complaint_Category__c,priority:c.Priority,department:c.Support_Department__c,estimatedResolution:(c.Resolution_Hours__c as String) ++ " hours",resolutionHours:c.Resolution_Hours__c,escalationRequired:c.Escalation_Required__c,status:c.Status,createdAt:ts(sfDate(c.CreatedDate)),updatedAt:ts(sfDate(c.LastModifiedDate)),processedAt:e.processedAt,resolutionDueAt:ts(sfDate(c.Resolution_Due_At__c)),source:c.Origin,processingMode:"live",classificationMode:(e.classificationMode default "rule-based"),salesforceCaseId:c.Id,salesforceCaseNumber:c.CaseNumber,history:e.history}
fun createdHistory(c,e) = {id:uuid(),"type":"created",title:"Ticket created",description:"Case creation and initial queue assignment confirmed.",status:"Open",timestamp:ts(sfDate(c.CreatedDate))}
fun statusHistory(old,newStatus,t) = {id:uuid(),"type":"status",title:"Status changed to " ++ newStatus,description:"Salesforce Case status update confirmed.",previousStatus:old,status:newStatus,timestamp:t}
fun allowed(old,next) = old == next or ((transitions[(old)] default []) contains next)
fun page(rows,q) = do {
 var lim = (q.limit default 50) as Number
 var off = (q.offset default 0) as Number
 ---
 {items:slice(rows,off,off+lim),total:sizeOf(rows),limit:lim,offset:off}
}
fun filtered(rows,q) = do {
 var needle = lower(q.q default "")
 var matching = rows filter ((t) -> (isEmpty(needle) or (lower(t.id ++ " " ++ t.complaint ++ " " ++ t.department) contains needle)) and (q.category == null or t.category == q.category) and (q.priority == null or t.priority == q.priority) and (q.status == null or t.status == q.status) and (q.department == null or t.department == q.department))
 var sorted = matching orderBy ((t) -> t.createdAt ++ t.id)
 ---
 if (q.sort == "oldest") sorted else if (q.sort == "priority") flatten(priorities map ((p) -> do {var group = sorted filter ($.priority == p) --- if (isEmpty(group)) [] else group[-1 to 0]})) else if (isEmpty(sorted)) [] else sorted[-1 to 0]
}
fun unread(msgs,role) = sizeOf(msgs filter ((m) -> m.sender != role and m.readAt == null))
fun newMessage(id,role,text) = {id:uuid(),ticketId:id,sender:role,text:text,createdAt:ts(now()),readAt:null,mode:"live"}
fun acknowledge(msgs,role,ids,t) = msgs map ((m) -> if (m.sender != role and m.readAt == null and (ids contains m.id)) put(m,"readAt",t) else m)
fun active(t) = not (["Resolved","Closed"] contains t.status)
fun metrics(rows,asOf) = do {
 var a = rows filter ((t) -> active(t))
 var total = sizeOf(rows)
 var done = total - sizeOf(a)
 ---
 {total:total,active:sizeOf(a),resolved:done,escalated:sizeOf(rows filter ($.status == "Escalated")),overdue:sizeOf(a filter ((t) -> (t.resolutionDueAt as DateTime) < asOf)),resolvedShare:if (total == 0) null else round(100*done/total)}
}
fun dayKey(t,zone) = ((t as DateTime) >> zone) as Date
fun analytics(rows,window,zone,asOf) = do {
 var today = (asOf >> zone) as Date
 var resolutions = flatten(rows map ((r) -> r.history filter ((h) -> h."type" == "status" and h.previousStatus != "Resolved" and h.status == "Resolved")))
 ---
 {asOf:ts(asOf),days:window,timeZone:zone,metrics:metrics(rows,asOf),priorityData:priorities map ((p) -> {name:p,count:sizeOf(rows filter ($.priority == p))}),departmentData:departments map ((d) -> do {var m=metrics(rows filter ($.department == d),asOf) --- {department:d,total:m.total,active:m.active,resolved:m.resolved,overdue:m.overdue}}),signalData:(0 to (window - 1)) map ((i) -> do {var d = today - days(window - 1 - i) --- {key:d as String,day:d as String {format:"d MMM",locale:"en"},incoming:sizeOf(rows filter ((r) -> dayKey(r.createdAt,zone) == d)),resolutions:sizeOf(resolutions filter ((h) -> dayKey(h.timestamp,zone) == d))}})}
}

// Phase 12B: outbox job and ticket history saved in the same serialized state write.
fun sf12Enqueue(e,kind) = do {
 var h = e.history[-1]
 var job = {jobId:h.id,ticketId:e.id,kind:kind,state:"pending"}
 var existing = e.outbox default []
 ---
 if (sizeOf(existing filter ($.jobId == job.jobId)) > 0) e
 else put(put(e,"outbox",existing ++ [job]),"phase12Eligible",(e.phase12Eligible default false) or kind == "ticket.created")
}
fun sf12Record(e,id,result) = do {
 var job = (e.outbox filter ($.jobId == id))[0]
 var stage = if (result == "queued") "jms" else "notification"
 var entryEvent = {id:uuid(),ticketId:e.id,stage:stage,state:if (result == "queued") "queued" else if (result == "accepted") "completed" else "failed",level:if (result == "queued") "info" else if (result == "accepted") "success" else "error",message:if (result == "queued") "ActiveMQ accepted the notification job." else if (result == "accepted") "Local SMTP capture accepted the notification (Mailpit)." else "Notification retries exhausted; job retained in dead-letter queue.",timestamp:ts(now()),mode:"live"}
 ---
 if (job.state == result or (["accepted","failed"] contains job.state)) e
 else put(put(e,"outbox",e.outbox map ((j) -> if (j.jobId == id) put(j,"state",result) else j)),"events",e.events ++ [entryEvent])
}
