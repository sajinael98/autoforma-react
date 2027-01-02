import React, {useMemo} from "react";
import {Model} from "survey-core";
import {Survey} from "survey-react-ui";
import "survey-core/survey-core.css";

export function Adapter({fields, report}) {
  const model = useMemo(() => {
    const survey = new Model({
      elements: fields.map(field=>({type:"text",name:field.name,title:field.label,isRequired:true,defaultValue:field.value})),
      showNavigationButtons:false, showQuestionNumbers:"off",
      textUpdateMode:"onTyping", checkErrorsMode:"onComplete",
    });
    return survey;
  },[fields]);
  return <>
    <Survey model={model}/>
    <button type="button" data-bench-submit onClick={() => {
      const valid = model.validate();
      report(valid ? "submitted" : "invalid", model.data);
    }}>Save</button>
  </>;
}
