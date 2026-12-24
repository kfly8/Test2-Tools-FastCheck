package Playground;

use v5.36;

# Runs the code of the examples in a browser, see ../.vitepress/theme/perl/runtime.js

use JSON::PP ();
use Test2::Util ();
use Time::HiRes ();

# There are no file descriptors to duplicate, nor any monotonic clock. To be done before
# loading Test2::API, which duplicates STDOUT and STDERR.
BEGIN {
    no warnings 'redefine';
    *Test2::Util::clone_io      = sub ($fh) { $fh };
    *Time::HiRes::clock_gettime = sub : prototype(;$) { Time::HiRes::time() };
}

use Test2::API ();

sub run ($file, $name) {
    $0 = $name;
    $| = 1;

    my $error = _execute($file);
    my $died  = length $error;
    print STDERR $error if $died;

    # What Test2 does when the process ends, but there is no process here
    my $hub = Test2::API::test2_stack()->top;
    print STDERR "# Tests were run but no plan was declared and done_testing() was not seen.\n"
        if !$died && $hub->count && !defined $hub->plan;

    report({
        died   => $died ? JSON::PP::true : JSON::PP::false,
        count  => $hub->count,
        failed => $hub->failed,
    });
}

# The last line of the output, for the page
sub report ($data) {
    print "\x1e", JSON::PP->new->canonical->ascii->encode($data), "\n";
}

# The code of the user belongs to main
package main;

sub Playground::_execute ($file) {
    local $@;
    do $file;
    return $@;
}

1;
