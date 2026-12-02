I also want to create
"So for the examples down below, you can adda nother table which its content is similar to leads"
and then when i open a session(you will display things i mentioned under, that needs a session to be fetched. and when the page is clicked, then you display info abot the clicked page(page specific) .
and when these informations appear for the selected page/selceted session, you need to divide them into two halves : the information list on the left is for that specific page/session; the infos on the right is that page info compared/based with many values (other pages, other converted sessions/other non converted sessions/all other sessions etc) (so left gives insight about current selected session +page ) and right contains that selected page/session compared with many other groups /sets of data.

so based on that display this information

Left
-"how many times is that page involved/opened in a converted session" (for any page selected in a certain selected conveted session) left half, answer is a number.  (+ if the #no is 3, 2 durtn in btn)
-"how many times is that page involved/opened in a non-converted session" (for any page selected in a certain selected non-conveted session) left half, answer is a number.

-"how many times is that page involved/opened in a non-converted session" (for any page selected in a certain selected non-conveted session) left half, answer is a number.






- ""how many times is that page involved/opened in all converted session" (for any page selected in a certain selected conveted session) 

(but i wont just do it like that I also want to take account of that. 



- page occurence in converted sessions.

(different one)
and page occurence frequency per converted session. (which is how many times)


average page open duration across converted sessions vs average page open duration on all NON-converted sessions only vs average page open duration on all sessions.


# and then an overall analysis:

how much time does it take for people to convert since session started. show all durations (only durations) then list durations of all conversions.

(this will have 2 versions: 1) Including leave (out of site durations(people might want this to analize if there is any page/content on page that pushes visitors in 

{{{}
"-"how many times is that page /opened (2 versions here: 
      a)batched (if page got opened 4 times in the session=counted as 1)1 per-sessi
      b) non-batched/ (however many times that page appeared in the session)
)" }}}

so combining this * by duration of that session

so better 
[/globe : 

    session 1 [
        appearance 1 :[
         [
            {
            start_time: **,
            end_time:**,
            full page info (1 page plate info) same thing fetched to create 1 page plate seen 2x+, and everything
            }
         
          ],


         appearance 2:[], 

         appearance 3,
      ], 
      {duration of session,
      range of the session,
       if it is converted or not}
     ] , 


    session 2

    session 3

    session 4


]



session.appearance[].length will give.
-------------------------------------------------------

V1 of crowd stress test against 100 visitors:
Mark check (evaluate.ts). Every mark of the site is run against the lead's history, and the results are saved. This happens whether or not any hook uses that mark. The 2.6 to 4.4 s is this step."
so basically every mark that was created was going to be checked against it , and when that lead arrives in the leads table already getting marked redy to display.

this is a waste checking them against each mark:

# Solution:
  No more check now and every coming lead" option, that goes only for the hook, the marks are going to be checked when they get applied.

  "Lead A arrives at second 0. A batch starts to check it and takes 3.5 s.
Lead B arrives at second 1, while that batch is still running. B cannot start until the batch ends, at second 3.5, so B waits 2.5 s before its own check even begins. Then B's check takes another 3.5 s."
===================================


A version field in the webhook body. Decide before the first customer uses webhooks.
The mark cap counts per person, not per site.
visitor_aliases grows faster than expected.
Dashboard cards wait for everything before showing anything.