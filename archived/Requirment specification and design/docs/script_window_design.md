# Script Window Design

Implement a scripting window that the clients can use to write scripts to control the robot.

Requirements:
 - The script should have context highlighting that matches the supported functionality.
 - Which means it should have access to all the objects and functions (api calls?) fron the main app
 and these should update ~real time..

 Python:
   + PyScript seems the most advanced, but it doesn't work well inside Vue components. 
      (https://github.com/pyscript/pyscript/discussions/1838)
   + Javascript implementations seem to lack support or doesn't have much functionality.
   + Trying: https://bugzpodder.github.io/pysandbox/

 Language Choices:
    - **Javascript?/Typescript?**
    - Rust is too complicated, and python just adds another layer...
 - iFrames:
    - Cannot made to run eval, or another safe way to run scripts. 
 - WebAssembly interpreter:
    + probably the best if we want things to be more complicated..
    + But not sure how much work needs to be done given the tools are pretty new..
    + QuickJS --  needs some twisting..! jerry rigged version works.
        but seems to be the best option (https://www.reddit.com/r/javascript/comments/1aogfvw/llrt_amazons_new_javascript_runtime_based_on/)
    + *interesting, but unrelated: (https://github.com/bytecodealliance/javy)
 - DSL: Implement a custom interpreter
    + Maybe better if the functionality is simple, wihout complex logic.
    + Can be the easiest way that is stil professional (no hacks, untested packages, weird safety issues)
    