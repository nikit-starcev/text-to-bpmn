export const EXAMPLE_SIMPLE = `BPMN
name "Simple Order"
  pool "Order Processing" as orderPool (50, 50)
    lane "Customer" as customerLane
      startEvent "Order Received" as startOrder (100, 180)
      userTask "Submit Order" as submitTask (300, 180)
      exclusiveGateway "Is Valid?" as validGw (500, 180)
      userTask "Correct Order" as correctTask (500, 330)
      endEvent "Order Rejected" as endRejected (700, 330)
      userTask "Confirm Receipt" as confirmTask (700, 180)
      endEvent "Order Complete" as endComplete (900, 180)
    lane "Support Team" as supportLane
      userTask "Verify Order" as verifyTask (700, 500)
      endEvent "Order Verified" as endVerified (900, 500)

  flow startOrder -> submitTask
  flow submitTask -> validGw
  flow validGw -> correctTask: "no"
  flow validGw -> confirmTask: "yes"
  flow correctTask -> verifyTask: "Corrected"
  flow verifyTask -> endVerified
  flow verifyTask -> endRejected: "Invalid"
  flow confirmTask -> endComplete`;

export const EXAMPLE_FULL = `BPMN
name "Invoice Processing"
  pool "Invoice Processing" as invoicePool (50, 50)
    lane "Accounts Payable" as apLane
      startEvent "Invoice Received" as startInv (100, 180)
      userTask "Enter Invoice Data" as enterTask (300, 180)
      exclusiveGateway "Amount < 1000?" as amountGw (500, 180)
      userTask "Auto Approve" as autoTask (700, 180)
      endEvent "Invoice Paid" as endPaid (900, 180)
      userTask "Review Invoice" as reviewTask (500, 330)
      exclusiveGateway "Approved?" as approvedGw (700, 330)
      endEvent "Invoice Rejected" as endRej (900, 420)
      userTask "Schedule Payment" as schedTask (500, 480)
      parallelGateway "Prepare" as prepGw (700, 480)
      serviceTask "Bank Transfer" as bankTask (700, 580)
      serviceTask "Update ERP" as erpTask (900, 580)
      endEvent "Payment Sent" as endSent (1100, 580)
    lane "Manager" as mgrLane
      userTask "Approve Exception" as exceptTask (900, 330)
      endEvent "Manual Paid" as endManual (1100, 330)

  flow startInv -> enterTask
  flow enterTask -> amountGw
  flow amountGw -> autoTask: "yes"
  flow amountGw -> reviewTask: "no"
  flow autoTask -> endPaid
  flow reviewTask -> approvedGw
  flow approvedGw -> schedTask: "yes"
  flow approvedGw -> exceptTask: "escalate"
  flow exceptTask -> schedTask
  flow exceptTask -> endManual
  flow schedTask -> prepGw
  flow prepGw -> bankTask
  flow prepGw -> erpTask
  flow bankTask -> endSent
  flow erpTask -> endSent

  message endPaid --> endSent: "Confirm"
  dataObject "Invoice PDF" as invoiceDoc (1100, 180)
  textAnnotation "Invoices under 1000\\nare auto-approved" as noteAuto (1300, 180) associatedWith autoTask`;

export const EXAMPLE_GATEWAYS = `BPMN
name "Gateway Examples"
  pool "Gateway Examples" as gwPool (50, 50)
    lane "Process" as procLane
      startEvent "Start" as startGw (100, 180)
      task "Do Work" as workTask (300, 180)
      parallelGateway "Split" as paraGw (500, 180)
      task "Task A" as taskA (700, 130)
      task "Task B" as taskB (700, 180)
      task "Task C" as taskC (700, 230)
      parallelGateway "Join" as joinGw (900, 180)
      exclusiveGateway "Check?" as xorGw (1100, 180)
      task "Yes Path" as yesTask (1300, 130)
      task "No Path" as noTask (1300, 230)
      inclusiveGateway "Merge" as incGw (1500, 180)
      task "Final Task" as finalTask (1700, 180)
      endEvent "End" as endGw (1900, 180)

  flow startGw -> workTask
  flow workTask -> paraGw
  flow paraGw -> taskA
  flow paraGw -> taskB
  flow paraGw -> taskC
  flow taskA -> joinGw
  flow taskB -> joinGw
  flow taskC -> joinGw
  flow joinGw -> xorGw
  flow xorGw -> yesTask: "yes"
  flow xorGw -> noTask: "no"
  flow yesTask -> incGw
  flow noTask -> incGw
  flow incGw -> finalTask
  flow finalTask -> endGw`;

export const EXAMPLES = {
  'Simple Order': EXAMPLE_SIMPLE,
  'Invoice Full': EXAMPLE_FULL,
  'Gateways Demo': EXAMPLE_GATEWAYS,
};

export const DEFAULT_EXAMPLE = EXAMPLE_SIMPLE;