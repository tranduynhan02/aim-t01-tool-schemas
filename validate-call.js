const Ajv = require("ajv");
const tool = require("./tool-definition.json");

const validate = new Ajv({ allErrors: true }).compile(tool.inputSchema);

function formatErrors(errors) {
  return errors.map((error) => {
    if (error.keyword === "required") {
      return `arguments.${error.params.missingProperty} is required; provide it before calling the tool.`;
    }
    if (error.keyword === "minimum" && error.instancePath === "/issue_number") {
      return "arguments.issue_number must be at least 1; provide a positive issue number.";
    }
    if (error.keyword === "type") {
      const field = error.instancePath.slice(1) || "arguments";
      return `arguments.${field} must be ${error.params.type}; correct its type and retry.`;
    }
    const field = error.instancePath.slice(1) || "arguments";
    return `arguments.${field} ${error.message}; correct this value and retry.`;
  });
}

function validateCall(args) {
  if (!validate(args)) {
    return {
      is_error: false,
      content: formatErrors(validate.errors)
    };
  }

  return {
    is_error: false,
    arguments: args
  };
}

module.exports = { validateCall };
