"""Manually authored fictional English training examples, no customer records."""
CATEGORY = {
'Billing': '''My card was debited for the same purchase twice
Please reverse the extra amount deducted from my wallet
The monthly membership fee is higher than agreed
I need a receipt for last month's payment
My refund has not reached my bank yet
The invoice includes an unexpected service charge
Why was my subscription renewed without my request
My bank statement shows two identical charges
The coupon discount was missing from the bill
I paid the fee but the balance still shows unpaid
Can you correct the amount on my invoice
I was billed after cancelling the membership
The checkout charged me the wrong amount
My reimbursement is still pending
The amount withdrawn from my card was incorrect
Please return the money taken for a cancelled purchase''',
'Technical': '''The mobile application freezes when I open settings
The screen turns blank after clicking save
The dashboard will not load any of my reports
The website crashes whenever I upload a document
An error appears each time I open the application
The search button does nothing when I click it
The system is responding very slowly this morning
I see a broken page instead of the expected screen
The software stops responding after the update
The export feature produces an empty file
The page keeps refreshing and loses my work
My attachment upload gets stuck halfway through
The form fails to submit even with valid details
The interface shows a spinning icon indefinitely
The download button opens a blank window
The program closes unexpectedly while I type''',
'Account': '''I forgot my password and need to regain access
My sign in credentials are being rejected
The verification code never arrives on my phone
Please help me update the email on my profile
I cannot log in after resetting my password
My account is locked after several attempts
The registration link has expired before activation
I need to change the phone number on my profile
The OTP is rejected even when entered correctly
Please assist with recovering my username
I am unable to access my personal profile
My new account has not been activated yet
I cannot remember the username I registered with
My email verification link is not working
How can I restore access to my membership profile
My authentication code expires before I receive it''',
'Delivery': '''The parcel has not reached my doorstep yet
The courier left my package at the wrong address
My shipment is delayed beyond the expected date
The tracking number has not updated in days
My order says delivered but nothing has arrived
The item arrived damaged inside the box
Please tell me when the driver will arrive
The shipping address on my order is incorrect
The delivery person did not contact me
My parcel was returned to the warehouse unexpectedly
The package contains a different item than ordered
I received only half of my shipment today
The promised arrival date has already passed
My consignment is still waiting to be dispatched
The courier cannot locate the missing parcel
The merchandise never reached my home''',
'Security': '''My account was hacked by someone else
There is an unauthorized transaction on my account
Someone has stolen my login credentials
I suspect fraud involving my payment information
An unfamiliar person is accessing my private data
My personal information appeared in a data breach
I noticed suspicious activity on my profile
An unknown device changed my security settings
Someone is impersonating me and using my details
My account recovery details were changed without permission
A stranger has taken control of my account
I received a phishing message asking for credentials
My private information was exposed to other users
I think my identity has been stolen online
An attacker is accessing my confidential information
There is a security breach involving customer records''',
'General Inquiry': '''Could you explain the services your company offers
I would like to learn about your opening hours
Where can I find the user guide for beginners
Please tell me how to contact your support staff
I have a question about available service plans
Can you provide more information about your company
I would like to know whether you serve my city
Please share the link to your help center
What are the usual business hours on weekends
Can someone explain the terms of your service
I am interested in learning about upcoming features
Where can I find your general support information
Please explain how to get started with the service
Do you offer assistance in other languages
I would like a brochure describing your offerings
Can you tell me about your company policies'''}
PRIORITY = {
'Critical': '''Someone hacked my account and stole sensitive data
Fraudulent activity is draining my bank balance
There is a security breach exposing private records
The entire system is down for every customer
An attacker has control of my personal profile
A data breach has exposed confidential information
An unauthorized transaction has just occurred
Our whole service is experiencing a system outage
My identity was stolen and is being misused
All users have lost access to the critical platform
Someone is actively stealing customer information
The production server is down and operations stopped''',
'High': '''I urgently need help because my work is blocked
I was charged twice and need an immediate correction
The app keeps crashing and I cannot finish my work
My login is blocked and I need access today
Please respond urgently because the deadline is today
I am unable to complete an important task
The website is not working and I cannot proceed
My order is needed immediately for an event
The verification has failed repeatedly and I am stuck
I cannot access my account before today's deadline
An important feature is unavailable and work stopped
Please fix this as soon as possible today''',
'Medium': '''My parcel arrived later than the promised date
I noticed a small error in my monthly invoice
The page sometimes loads more slowly than usual
I would like to update my profile information
The tracking status has not changed since yesterday
The report shows an incorrect date occasionally
My refund is taking longer than expected
The item received was a different color
The application has a minor display issue
My membership details need a routine correction
My shipment is delayed by one day
Please check the missing discount on my receipt''',
'Low': '''I would like information about your service plans
Please share your opening hours for next week
Where can I find the user documentation
Could you describe your available features
I have a general question about your company
I want to learn how your service works
Please send me the link to your help center
Do you provide support on weekends
Can you explain your terms and conditions
I am curious about the upcoming features
Where can I read about your company policies
Please tell me how to get started sometime'''}
SENTIMENT = {
'negative': '''I am extremely frustrated with this repeated problem
This service has been disappointing and terrible
I am upset that nobody has helped me yet
I hate having to repeat the same complaint
This is unacceptable and I feel very annoyed
I am angry about the poor support experience
The situation is exhausting and really frustrating
I regret choosing this awful service
I am worried and unhappy about this issue
I feel let down by the constant delays
The experience has been dreadful from the beginning
I am disappointed that the problem remains unresolved''',
'neutral': '''Please provide the current status of my request
I would like to change the address on my profile
The order is scheduled to arrive on Friday
Can you tell me the steps to reset a password
Please send a copy of the latest invoice
I have a question about the available plans
The account was created last month
Please confirm the date of the next delivery
I am requesting information about the service
The form contains three required fields
Could you explain the process for registration
My reference number is listed in the receipt''',
'positive': '''Thank you for the excellent and helpful support
I am very happy with the quick response
The service has been wonderful and reliable
I appreciate your friendly assistance today
Great job resolving my request so quickly
I am delighted with the service I received
Your team was fantastic and very professional
I love how easy the application is to use
I am grateful for the prompt helpful response
The support experience was amazing thank you
I am pleased that everything works well now
Thanks for making the process so pleasant'''}
